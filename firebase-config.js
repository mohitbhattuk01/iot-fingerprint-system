// firebaseConfig.js
// Replace with your project's config if needed
const firebaseConfig = {
  apiKey: "AIzaSyAjRoAgz_n5t1J4RyF02YIU7cmJhaZSu20",
  authDomain: "iot-4aa3f.firebaseapp.com",
  databaseURL: "https://iot-4aa3f-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "iot-4aa3f",
  storageBucket: "iot-4aa3f.firebasestorage.app",
  messagingSenderId: "999352321213",
  appId: "1:999352321213:web:fb0aacc9d957f0227be3d4",
};

// Initialize (compat)
if (typeof firebase !== 'undefined' && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}