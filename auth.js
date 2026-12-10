(() => {
  const message = document.getElementById("authMessage");
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");

  function showMessage(text, isError = false) {
    if (!message) return;
    message.textContent = text;
    message.style.color = isError ? "#ff7777" : "#72e6a1";
    message.hidden = false;
    message.classList.add("visible");
    message.classList.toggle("error", isError);
  }

  function setButtonBusy(button, busy) {
    if (button) button.disabled = busy;
  }

  async function getAuth() {
    try {
      return await window.odrsFirebaseReady;
    } catch (error) {
      showMessage(error.message || "Authentication is not configured. Please try again later.", true);
      throw error;
    }
  }

  window.odrsGoogleSignIn = async (button) => {
    setButtonBusy(button, true);
    showMessage("Connecting to Google...");

    try {
      const auth = await getAuth();
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await auth.signInWithPopup(provider);
      window.location.replace("/home");
    } catch (error) {
      if (error.code !== "auth/popup-closed-by-user" &&
          error.code !== "auth/cancelled-popup-request") {
        showMessage(error.message || "Unable to sign in with Google. Please try again.", true);
      }
      setButtonBusy(button, false);
    }
  };

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector("button[type='submit']");
    setButtonBusy(button, true);
    showMessage("Checking your account...");

    try {
      const auth = await getAuth();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      const credential = await auth.signInWithEmailAndPassword(email, password);
      const user = credential.user;

      if (!user.emailVerified) {
        await auth.signOut();
        showMessage("Please verify your email before logging in. Check your inbox for the verification link.", true);
        setButtonBusy(button, false);
        return;
      }

      window.location.replace("/home");
    } catch (error) {
      const friendly = {
        "auth/invalid-credential": "Incorrect email or password. Please check your details.",
        "auth/user-not-found": "No account was found with this email address.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/too-many-requests": "Too many attempts. Please wait and try again.",
        "auth/network-request-failed": "Network error. Check your internet connection and try again."
      };
      showMessage(friendly[error.code] || error.message || "Unable to log in. Please try again.", true);
      setButtonBusy(button, false);
    }
  });

  signupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = signupForm.querySelector("button[type='submit']");
    setButtonBusy(button, true);
    showMessage("Creating your account...");

    try {
      const auth = await getAuth();
      const username = document.getElementById("signupUsername").value.trim();
      const email = document.getElementById("signupEmail").value.trim();
      const password = document.getElementById("signupPassword").value;

      if (password.length < 6) {
        showMessage("Use a password with at least 6 characters.", true);
        setButtonBusy(button, false);
        return;
      }

      const credential = await auth.createUserWithEmailAndPassword(email, password);
      await credential.user.updateProfile({ displayName: username });
      await credential.user.sendEmailVerification();
      await auth.signOut();

      showMessage("Account created! Check your email and verify your address before logging in.");
      signupForm.reset();
      setButtonBusy(button, false);
    } catch (error) {
      const friendly = {
        "auth/email-already-in-use": "An account already exists with this email. Please log in instead.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/weak-password": "Choose a stronger password with at least 6 characters.",
        "auth/network-request-failed": "Network error. Check your internet connection and try again."
      };
      showMessage(friendly[error.code] || error.message || "Unable to create your account. Please try again.", true);
      setButtonBusy(button, false);
    }
  });

  // Populate the signed-in user's profile on the protected home page.
  if (!loginForm && !signupForm) {
    getAuth().then((auth) => {
      auth.onAuthStateChanged((user) => {
        if (!user || (!user.emailVerified && user.providerData.every((provider) => provider.providerId !== "google.com"))) {
          window.location.replace("/login");
          return;
        }

        const username = user.displayName || user.email?.split("@")[0] || "ODRS User";
        const email = user.email || "";
        ["userName", "sidebarUserName"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = username;
        });
        ["userEmail", "sidebarUserEmail"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = email;
        });
      });
    }).catch(() => window.location.replace("/login"));
  }

  window.odrsLogout = async (event) => {
    if (event) event.preventDefault();

    try {
      const auth = await getAuth();
      await auth.signOut();
      window.location.replace("/");
    } catch (_) {
      alert("Unable to sign out. Please try again.");
    }
    return false;
  };
})();
