// Get DOM elements
const loginBox = document.getElementById("loginBox");
const registerBox = document.getElementById("registerBox");
const forgotBox = document.getElementById("forgotBox");
const loginEmail = document.getElementById("loginEmail");
const loginPass = document.getElementById("loginPass");
const loginMsg = document.getElementById("loginMsg");
const regName = document.getElementById("regName");
const regEmail = document.getElementById("regEmail");
const regPass = document.getElementById("regPass");
const regMsg = document.getElementById("regMsg");
const forgotEmail = document.getElementById("forgotEmail");
const newPass = document.getElementById("newPass");
const forgotMsg = document.getElementById("forgotMsg");

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', function() {
  if(localStorage.getItem('isLoggedIn') === 'true') {
    window.location.href = 'dashboard.html';
    return;
  }

  // Add Enter key support for forms
  loginPass.addEventListener('keypress', function(e) {
    if(e.key === 'Enter') {
      login();
    }
  });

  regPass.addEventListener('keypress', function(e) {
    if(e.key === 'Enter') {
      register();
    }
  });

  newPass.addEventListener('keypress', function(e) {
    if(e.key === 'Enter') {
      resetPassword();
    }
  });
});

function showRegister(){
  loginBox.classList.add("hide");
  registerBox.classList.remove("hide");
  loginMsg.innerText = "";
  regMsg.innerText = "";
}

function showForgot(){
  loginBox.classList.add("hide");
  forgotBox.classList.remove("hide");
  loginMsg.innerText = "";
  forgotMsg.innerText = "";
}

function showLogin(){
  registerBox.classList.add("hide");
  forgotBox.classList.add("hide");
  loginBox.classList.remove("hide");
  loginMsg.innerText = "";
  regMsg.innerText = "";
  forgotMsg.innerText = "";
}

function login(){
  const email = loginEmail.value.trim();
  const password = loginPass.value;
  
  if(!email || !password){
    loginMsg.innerText = "Enter Email and Password";
    loginMsg.style.color = "red";
    return;
  }

  // Get registered users from localStorage
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const user = users.find(u => u.email === email && u.password === password);

  if(user){
    // Set logged in user
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('currentUser', JSON.stringify(user));
    loginMsg.innerText = "Login Successful! Redirecting...";
    loginMsg.style.color = "green";
    
    // Redirect to dashboard after a short delay
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1000);
  } else {
    loginMsg.innerText = "Invalid email or password";
    loginMsg.style.color = "red";
  }
}

function register(){
  const name = regName.value.trim();
  const email = regEmail.value.trim();
  const password = regPass.value;

  if(!name || !email || !password){
    regMsg.innerText = "All fields required";
    regMsg.style.color = "red";
    return;
  }

  // Get existing users
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  
  // Check if user already exists
  if(users.find(u => u.email === email)){
    regMsg.innerText = "Email already registered";
    regMsg.style.color = "red";
    return;
  }

  // Add new user with registration date
  users.push({ 
    name, 
    email, 
    password,
    registeredDate: new Date().toISOString()
  });
  localStorage.setItem('users', JSON.stringify(users));
  
  regMsg.innerText = "Registration Successful! Please login.";
  regMsg.style.color = "green";
  
  // Clear form and redirect to login after delay
  setTimeout(() => {
    regName.value = "";
    regEmail.value = "";
    regPass.value = "";
    showLogin();
  }, 1500);
}

function resetPassword(){
  const email = forgotEmail.value.trim();
  const password = newPass.value;

  if(!email || !password){
    forgotMsg.innerText = "Fill all details";
    forgotMsg.style.color = "red";
    return;
  }

  // Get existing users
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const userIndex = users.findIndex(u => u.email === email);

  if(userIndex === -1){
    forgotMsg.innerText = "Email not found";
    forgotMsg.style.color = "red";
    return;
  }

  // Update password
  users[userIndex].password = password;
  localStorage.setItem('users', JSON.stringify(users));
  
  forgotMsg.innerText = "Password Updated Successfully! Please login.";
  forgotMsg.style.color = "green";
  
  setTimeout(() => {
    forgotEmail.value = "";
    newPass.value = "";
    showLogin();
  }, 1500);
}

