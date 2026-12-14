export default {

	tokenCheckInterval: null,
	// Validate session before navigating
	// navigateTo keeps ?branch= in the URL: Appsmith reloads appsmith.store from a branch-suffixed localStorage key, so a URL without it loses the session on refresh.
	ValidateSession: () => {
		if (!appsmith.store?.token || !this.isTokenValid(appsmith.store?.token) || !appsmith.store?.user) {
			navigateTo("Login", { branch: appsmith.URL.queryParams.branch || "master" });
			showAlert("Session expired, please log in again.", "error");
			return false;
		}
		// Check if interval already exists to prevent multiple intervals
		if (!this.tokenCheckInterval) {
			this.tokenCheckInterval = setInterval(() => {
				if (!this.isTokenValid(appsmith.store.token)) {
					console.log("invalid token")
					clearInterval(this.tokenCheckInterval); // Stop further checks
					this.tokenCheckInterval = null; // Reset variable
					navigateTo("Login", { branch: appsmith.URL.queryParams.branch || "master" });
					showAlert("Session expired, please log in again.", "error");
				}
			}, 5000);
		}

		return true;
	},
	isTokenValid:(token) =>{
		if(!token){
			return false;
		}
		try {
			const payload = JSON.parse(atob(token.split('.')[1])); // Decode payload
			const currentTime = Math.floor(Date.now() / 1000); // Get current time in seconds
			return payload.exp > currentTime; // Check if token is still valid
		} catch (error) {
			return false; // Return false if token is invalid
		}
	},
	logout: async ()=>{
		await Promise.all([
			removeValue("user"),
			removeValue("token"),
			clearInterval(this.tokenCheckInterval)
		])
		navigateTo("Login", { branch: appsmith.URL.queryParams.branch || "master" })
	},
	
	signIn: async () => {
    if (inp_email.text == "" || inp_password.text == "") {
      return showAlert('Invalid email/password combination', 'error');
    }

    const { data: { oauth_token, user } } = await AzeerLogin.run();

    if (oauth_token) {
      storeValue('token', oauth_token)
        .then(() => {
          storeValue('user', user);
          navigateTo("Migration Form", { branch: appsmith.URL.queryParams.branch || "master" });
          showAlert('Welcome back ' + user.name, 'success');
        });

      return true;
    } else {
      return showAlert('Invalid email/password combination', 'error');
    }
  }
}