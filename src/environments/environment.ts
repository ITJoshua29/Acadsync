export const environment = {
  production: false,
  firebase: {
    // Values from google-services.json (Android). For full web accuracy, confirm in Firebase Console > Web app config.
    apiKey: 'AIzaSyARJoD3UfsLSjK1oJnT8UdKXzzTkoTMPMc',
    authDomain: 'acadsync-88ef7.firebaseapp.com',
    projectId: 'acadsync-88ef7',
    storageBucket: 'acadsync-88ef7.firebasestorage.app',
    messagingSenderId: '316997003500',
    appId: 'YOUR_WEB_APP_ID', // Replace with Web app appId (1:...:web:...) from Firebase Console
  },
  demo: {
    adminEmail: 'acadsync@admin.edu.ph',
    adminPassword: 'Acadsync2026',
    studentEmail: 'student@studybuddy.demo',
    studentPassword: 'DemoStudent123!',
  },
  // EmailJS sends the generated Student ID to the student's Gmail from the
  // browser, so no paid server is required. Create a free account at
  // https://www.emailjs.com, connect a Gmail service, and add a template whose
  // "To Email" field is {{to_email}}. Then paste the three IDs below.
  emailjs: {
    serviceId: 'service_08bshkj',
    templateId: 'template_1w97w1m',
    publicKey: 'wFqKucUT8HH0P_NTh',
  },
};
