// Set this to the HTTPS origin of the deployed PythonAnywhere app.
window.XENIOS_API = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://127.0.0.1:8785'
  : 'https://xeniosbarber.pythonanywhere.com';

// Paste the public measurement ID from the site's GA4 web stream here.
window.XENIOS_GA4_ID = '';
