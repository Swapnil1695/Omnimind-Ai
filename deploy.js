#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

class DeploymentScript {
  constructor() {
    this.environment = process.env.NODE_ENV || 'development';
    this.projectRoot = path.dirname(__dirname);
  }

  async deploy() {
    console.log(`🚀 Starting deployment for ${this.environment} environment...\n`);
    
    try {
      // 1. Run tests
      await this.runTests();
      
      // 2. Build frontend
      await this.buildFrontend();
      
      // 3. Build backend
      await this.buildBackend();
      
      // 4. Docker build
      await this.dockerBuild();
      
      // 5. Deploy based on environment
      switch(this.environment) {
        case 'production':
          await this.deployProduction();
          break;
        case 'staging':
          await this.deployStaging();
          break;
        default:
          await this.deployDevelopment();
      }
      
      console.log('\n✅ Deployment completed successfully!');
      
    } catch (error) {
      console.error('\n❌ Deployment failed:', error.message);
      process.exit(1);
    }
  }

  async runTests() {
    console.log('🧪 Running tests...');
    
    try {
      execSync('npm test', { stdio: 'inherit' });
      console.log('✅ Tests passed\n');
    } catch (error) {
      throw new Error('Tests failed');
    }
  }

  async buildFrontend() {
    console.log('🔨 Building frontend...');
    
    try {
      execSync('npm run build', { 
        cwd: path.join(this.projectRoot, 'client'),
        stdio: 'inherit' 
      });
      console.log('✅ Frontend built successfully\n');
    } catch (error) {
      throw new Error('Frontend build failed');
    }
  }

  async buildBackend() {
    console.log('🔨 Building backend...');
    
    try {
      // Clean previous build
      if (fs.existsSync('dist')) {
        fs.rmSync('dist', { recursive: true });
      }
      
      execSync('npm run build', { stdio: 'inherit' });
      console.log('✅ Backend built successfully\n');
    } catch (error) {
      throw new Error('Backend build failed');
    }
  }

  async dockerBuild() {
    console.log('🐳 Building Docker image...');
    
    try {
      const tag = `omnimind-ai:${this.environment}-${Date.now()}`;
      execSync(`docker build -t ${tag} .`, { stdio: 'inherit' });
      
      // Tag for registry
      const registryTag = `registry.omnimind.ai/${tag}`;
      execSync(`docker tag ${tag} ${registryTag}`, { stdio: 'inherit' });
      
      // Push to registry
      execSync(`docker push ${registryTag}`, { stdio: 'inherit' });
      
      console.log('✅ Docker image built and pushed\n');
    } catch (error) {
      throw new Error('Docker build failed');
    }
  }

  async deployProduction() {
    console.log('🚀 Deploying to production...');
    
    try {
      // Update Kubernetes deployment
      execSync('kubectl apply -f k8s/production/', { stdio: 'inherit' });
      
      // Wait for rollout
      execSync('kubectl rollout status deployment/omnimind-api', { stdio: 'inherit' });
      execSync('kubectl rollout status deployment/omnimind-frontend', { stdio: 'inherit' });
      
      // Scale if needed
      execSync('kubectl scale deployment omnimind-api --replicas=3', { stdio: 'inherit' });
      
      console.log('✅ Production deployment complete\n');
    } catch (error) {
      throw new Error('Production deployment failed');
    }
  }

  async deployStaging() {
    console.log('🚀 Deploying to staging...');
    
    try {
      // Similar to production but with fewer replicas
      execSync('kubectl apply -f k8s/staging/', { stdio: 'inherit' });
      execSync('kubectl rollout status deployment/omnimind-api-staging', { stdio: 'inherit' });
      
      console.log('✅ Staging deployment complete\n');
    } catch (error) {
      throw new Error('Staging deployment failed');
    }
  }

  async deployDevelopment() {
    console.log('🚀 Deploying to development...');
    
    try {
      // Use docker-compose for development
      execSync('docker-compose up -d --build', { stdio: 'inherit' });
      
      // Run migrations
      execSync('npm run migrate', { stdio: 'inherit' });
      
      // Seed database if needed
      if (process.env.SEED_DATABASE === 'true') {
        execSync('npm run seed', { stdio: 'inherit' });
      }
      
      console.log('✅ Development deployment complete\n');
    } catch (error) {
      throw new Error('Development deployment failed');
    }
  }

  async rollback() {
    console.log('↩️ Rolling back deployment...');
    
    try {
      if (this.environment === 'production') {
        execSync('kubectl rollout undo deployment/omnimind-api', { stdio: 'inherit' });
        execSync('kubectl rollout undo deployment/omnimind-frontend', { stdio: 'inherit' });
      } else if (this.environment === 'staging') {
        execSync('kubectl rollout undo deployment/omnimind-api-staging', { stdio: 'inherit' });
      } else {
        execSync('docker-compose down', { stdio: 'inherit' });
      }
      
      console.log('✅ Rollback complete\n');
    } catch (error) {
      console.error('❌ Rollback failed:', error.message);
    }
  }

  async healthCheck() {
    console.log('🏥 Running health checks...');
    
    try {
      const urls = [
        `${process.env.API_URL}/health`,
        `${process.env.FRONTEND_URL}`,
        `${process.env.API_URL}/api/v1/health`
      ];
      
      for (const url of urls) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            console.log(`✅ ${url} is healthy`);
          } else {
            console.log(`❌ ${url} returned ${response.status}`);
          }
        } catch (error) {
          console.log(`❌ ${url} failed: ${error.message}`);
        }
      }
      
      console.log('\n✅ Health checks completed\n');
    } catch (error) {
      console.error('❌ Health checks failed:', error.message);
    }
  }
}

// CLI interface
const script = new DeploymentScript();
const command = process.argv[2];

switch(command) {
  case 'deploy':
    script.deploy();
    break;
  case 'rollback':
    script.rollback();
    break;
  case 'health':
    script.healthCheck();
    break;
  default:
    console.log('Usage: node deploy.js [deploy|rollback|health]');
    process.exit(1);
}