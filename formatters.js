// Format numbers with commas
export const formatNumber = (number, options = {}) => {
  if (number === null || number === undefined) return 'N/A';
  
  const {
    decimals = 0,
    locale = 'en-US',
    style = 'decimal',
    currency = 'USD',
    notation = 'standard',
  } = options;
  
  const formatter = new Intl.NumberFormat(locale, {
    style,
    currency: style === 'currency' ? currency : undefined,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    notation,
  });
  
  return formatter.format(number);
};

// Format percentage
export const formatPercentage = (number, decimals = 1) => {
  if (number === null || number === undefined) return 'N/A';
  
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(number / 100);
};

// Format duration (seconds to human readable)
export const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined) return 'N/A';
  
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  const parts = [];
  
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
  
  return parts.join(' ');
};

// Format date range
export const formatDateRange = (startDate, endDate, options = {}) => {
  if (!startDate || !endDate) return 'N/A';
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 'Invalid date';
  
  const {
    format = 'short',
    separator = ' - ',
  } = options;
  
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  const sameDay = sameMonth && start.getDate() === end.getDate();
  
  if (sameDay) {
    return formatDate(start, format);
  }
  
  const startFormat = format === 'long' 
    ? 'MMM d, yyyy' 
    : sameYear ? 'MMM d' : 'MMM d, yyyy';
  
  const endFormat = format === 'long' 
    ? 'MMM d, yyyy' 
    : 'MMM d, yyyy';
  
  return `${formatDate(start, startFormat)}${separator}${formatDate(end, endFormat)}`;
};

// Format file name (truncate if too long)
export const formatFileName = (fileName, maxLength = 30) => {
  if (!fileName) return '';
  
  if (fileName.length <= maxLength) return fileName;
  
  const extensionIndex = fileName.lastIndexOf('.');
  if (extensionIndex === -1) {
    return fileName.substring(0, maxLength - 3) + '...';
  }
  
  const name = fileName.substring(0, extensionIndex);
  const extension = fileName.substring(extensionIndex);
  
  if (name.length <= maxLength - extension.length - 3) {
    return fileName;
  }
  
  const truncatedName = name.substring(0, maxLength - extension.length - 3);
  return truncatedName + '...' + extension;
};

// Format byte size to human readable
export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

// Format phone number
export const formatPhoneNumber = (phoneNumber) => {
  if (!phoneNumber) return '';
  
  // Remove all non-digit characters
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  // Format based on length
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  } else if (cleaned.length === 11) {
    return `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  } else {
    return phoneNumber;
  }
};

// Format credit card number (masked)
export const formatCreditCard = (cardNumber, mask = true) => {
  if (!cardNumber) return '';
  
  // Remove all non-digit characters
  const cleaned = cardNumber.replace(/\D/g, '');
  
  if (mask) {
    // Show only last 4 digits
    if (cleaned.length >= 4) {
      return `**** **** **** ${cleaned.slice(-4)}`;
    }
    return '**** **** ****';
  } else {
    // Format with spaces
    const parts = cleaned.match(/.{1,4}/g);
    return parts ? parts.join(' ') : cleaned;
  }
};

// Format social security number (masked)
export const formatSSN = (ssn, mask = true) => {
  if (!ssn) return '';
  
  // Remove all non-digit characters
  const cleaned = ssn.replace(/\D/g, '');
  
  if (mask) {
    // Show only last 4 digits
    if (cleaned.length >= 4) {
      return `***-**-${cleaned.slice(-4)}`;
    }
    return '***-**-****';
  } else {
    // Format with dashes
    if (cleaned.length === 9) {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 5)}-${cleaned.slice(5)}`;
    }
    return cleaned;
  }
};

// Format time ago
export const formatTimeAgo = (date) => {
  if (!date) return 'N/A';
  
  const now = new Date();
  const then = new Date(date);
  const diff = now - then;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);
  
  if (years > 0) return `${years} year${years > 1 ? 's' : ''} ago`;
  if (months > 0) return `${months} month${months > 1 ? 's' : ''} ago`;
  if (weeks > 0) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
};

// Format large numbers (e.g., 1.5K, 2.3M)
export const formatLargeNumber = (number, decimals = 1) => {
  if (number === null || number === undefined) return 'N/A';
  
  if (Math.abs(number) >= 1.0e9) {
    return (number / 1.0e9).toFixed(decimals) + 'B';
  }
  
  if (Math.abs(number) >= 1.0e6) {
    return (number / 1.0e6).toFixed(decimals) + 'M';
  }
  
  if (Math.abs(number) >= 1.0e3) {
    return (number / 1.0e3).toFixed(decimals) + 'K';
  }
  
  return number.toString();
};

// Format progress percentage with color
export const formatProgress = (progress) => {
  if (progress === null || progress === undefined) return 'N/A';
  
  const percentage = Math.min(100, Math.max(0, progress));
  
  let color = 'text-green-600';
  if (percentage < 30) color = 'text-red-600';
  else if (percentage < 70) color = 'text-yellow-600';
  else if (percentage < 90) color = 'text-blue-600';
  
  return {
    percentage,
    formatted: `${percentage}%`,
    color,
  };
};

// Format task status with icon and color
export const formatTaskStatus = (status) => {
  const statusMap = {
    'todo': { label: 'To Do', color: 'bg-gray-100 text-gray-800', icon: '○' },
    'in-progress': { label: 'In Progress', color: 'bg-blue-100 text-blue-800', icon: '↻' },
    'review': { label: 'In Review', color: 'bg-purple-100 text-purple-800', icon: '👁️' },
    'completed': { label: 'Completed', color: 'bg-green-100 text-green-800', icon: '✓' },
    'blocked': { label: 'Blocked', color: 'bg-red-100 text-red-800', icon: '⛔' },
  };
  
  return statusMap[status] || { label: 'Unknown', color: 'bg-gray-100 text-gray-800', icon: '?' };
};

// Format project priority
export const formatPriority = (priority) => {
  const priorityMap = {
    'low': { label: 'Low', color: 'bg-gray-100 text-gray-800', icon: '⬇️' },
    'medium': { label: 'Medium', color: 'bg-blue-100 text-blue-800', icon: '➡️' },
    'high': { label: 'High', color: 'bg-orange-100 text-orange-800', icon: '⬆️' },
    'critical': { label: 'Critical', color: 'bg-red-100 text-red-800', icon: '🔥' },
  };
  
  return priorityMap[priority] || { label: 'Unknown', color: 'bg-gray-100 text-gray-800', icon: '?' };
};

// Format notification type
export const formatNotificationType = (type) => {
  const typeMap = {
    'info': { label: 'Info', color: 'bg-blue-100 text-blue-800', icon: 'ℹ️' },
    'success': { label: 'Success', color: 'bg-green-100 text-green-800', icon: '✓' },
    'warning': { label: 'Warning', color: 'bg-yellow-100 text-yellow-800', icon: '⚠️' },
    'error': { label: 'Error', color: 'bg-red-100 text-red-800', icon: '❌' },
    'system': { label: 'System', color: 'bg-purple-100 text-purple-800', icon: '⚙️' },
  };
  
  return typeMap[type] || { label: 'Unknown', color: 'bg-gray-100 text-gray-800', icon: '?' };
};

// Format user role
export const formatUserRole = (role) => {
  const roleMap = {
    'user': { label: 'User', color: 'bg-blue-100 text-blue-800' },
    'admin': { label: 'Admin', color: 'bg-purple-100 text-purple-800' },
    'manager': { label: 'Manager', color: 'bg-green-100 text-green-800' },
    'guest': { label: 'Guest', color: 'bg-gray-100 text-gray-800' },
  };
  
  return roleMap[role] || { label: 'Unknown', color: 'bg-gray-100 text-gray-800' };
};

// Format subscription plan
export const formatSubscriptionPlan = (plan) => {
  const planMap = {
    'free': { label: 'Free', color: 'bg-gray-100 text-gray-800', features: ['Basic features', 'Limited projects'] },
    'pro': { label: 'Pro', color: 'bg-blue-100 text-blue-800', features: ['Advanced features', 'Unlimited projects'] },
    'business': { label: 'Business', color: 'bg-purple-100 text-purple-800', features: ['Team features', 'Priority support'] },
    'enterprise': { label: 'Enterprise', color: 'bg-green-100 text-green-800', features: ['Custom features', 'Dedicated support'] },
  };
  
  return planMap[plan] || { label: 'Unknown', color: 'bg-gray-100 text-gray-800', features: [] };
};

// Format time in 12-hour format
export const formatTime12Hour = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  
  hours = hours % 12;
  hours = hours ? hours : 12; // Convert 0 to 12
  
  return `${hours}:${minutes} ${ampm}`;
};

// Format time in 24-hour format
export const formatTime24Hour = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  
  return `${hours}:${minutes}`;
};

// Format date for input type="date"
export const formatDateForInput = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  return d.toISOString().split('T')[0];
};

// Format date for input type="datetime-local"
export const formatDateTimeForInput = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const isoString = d.toISOString();
  return isoString.substring(0, isoString.length - 1); // Remove trailing 'Z'
};

// Format list as comma-separated string
export const formatList = (items, maxItems = 5) => {
  if (!items || !Array.isArray(items)) return '';
  
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  
  if (items.length <= maxItems) {
    return items.join(', ');
  }
  
  return `${items.slice(0, maxItems).join(', ')} and ${items.length - maxItems} more`;
};

// Format currency with symbol
export const formatCurrencyWithSymbol = (amount, currency = 'USD') => {
  if (amount === null || amount === undefined) return '';
  
  const symbols = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'JPY': '¥',
    'CAD': 'CA$',
    'AUD': 'A$',
  };
  
  const symbol = symbols[currency] || currency;
  const formatted = formatNumber(amount, { style: 'decimal', decimals: 2 });
  
  return `${symbol}${formatted}`;
};

// Format percentage change with color
export const formatPercentageChange = (change) => {
  if (change === null || change === undefined) return { formatted: 'N/A', color: 'text-gray-600' };
  
  const isPositive = change > 0;
  const isNegative = change < 0;
  
  const color = isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-gray-600';
  const sign = isPositive ? '+' : '';
  
  return {
    formatted: `${sign}${change.toFixed(1)}%`,
    color,
    isPositive,
    isNegative,
  };
};

// Export all formatters
export default {
  formatNumber,
  formatPercentage,
  formatDuration,
  formatDateRange,
  formatFileName,
  formatBytes,
  formatPhoneNumber,
  formatCreditCard,
  formatSSN,
  formatTimeAgo,
  formatLargeNumber,
  formatProgress,
  formatTaskStatus,
  formatPriority,
  formatNotificationType,
  formatUserRole,
  formatSubscriptionPlan,
  formatTime12Hour,
  formatTime24Hour,
  formatDateForInput,
  formatDateTimeForInput,
  formatList,
  formatCurrencyWithSymbol,
  formatPercentageChange,
};