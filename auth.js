(() => {
  const client = window.odrsSupabase;
  const message = document.getElementById("authMessage");

  function showMessage(text, isError = false) {
    if (!message) return;
    message.textContent = text;
    message.style.color = isError ? "#ff7777" : "#72e6a1";
    message.hidden = false;
  }

  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Signing in...";
    showMessage("Checking your account...");

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const { data, error } = await client.auth.signInWithPassword({ email, password });

    if (error) {
      showMessage(error.message, true);
      button.disabled = false;
      button.textContent = "Login";
      return;
    }

    if (data.session) window.location.replace("/home");
  });

  signupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = signupForm.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Creating account...";
    showMessage("Creating your account...");

    const username = document.getElementById("signupUsername").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    if (password.length < 6) {
      showMessage("Use a password with at least 6 characters.", true);
      button.disabled = false;
      button.textContent = "Create Account";
      return;
    }

    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { username },
        emailRedirectTo: window.location.origin + "/home"
      }
    });

    if (error) {
      showMessage(error.message, true);
      button.disabled = false;
      button.textContent = "Create Account";
      return;
    }

    if (data.session) {
      window.location.replace("/home");
      return;
    }

    showMessage("Account created. Check your email to confirm your account, then log in.");
    button.disabled = false;
    button.textContent = "Create Account";
  });

  // Populate the signed-in user's profile on the protected home page.
  if (!loginForm && !signupForm) {
    client.auth.getUser().then(({ data, error }) => {
      if (error || !data.user) {
        window.location.replace("/login");
        return;
      }
      const user = data.user;
      const username = user.user_metadata?.username || user.email?.split("@")[0] || "ODRS User";
      const email = user.email || "";
      ["userName", "sidebarUserName"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = username;
      });
      ["userEmail", "sidebarUserEmail"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = email;
      });
    });
  }

  window.odrsLogout = async (event) => {
    if (event) event.preventDefault();
    const { error } = await client.auth.signOut();
    if (error) {
      alert("Unable to sign out. Please try again.");
      return false;
    }
    window.location.replace("/login");
    return false;
  };
})();
