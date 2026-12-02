export default {
	ActiveAgent: null,
	//ActiveAgentExtension: used on the create new extension modal
	ActiveAgentExtension: null,
	ActiveBusinessId: null,
	ActiveTenant: null,
	SelectedTenant: null,

	// Fetch agent list based on selected business
	AgentList: async () => {
		if (!inp_AzeerBusiness.selectedOptionValue) return [];
		await GetAgentList.run();
		return GetAgentList.data?.data || [];
	},

	// Handle business ID changes
	BusinessIdChanged: async () => {
		const selectedBusinessId = inp_AzeerBusiness.selectedOptionValue;
		if (!selectedBusinessId) return this.resetActiveData();

		this.ActiveBusinessId = selectedBusinessId;

		this.ActiveAgent = null;
		this.ActiveTenant = null;
		await GetAgentList.clear();
		await GetBusinessTenant.clear();
		await GetBusinessExtensionsList.clear();
		GetBusinessTenant.run().then(async ()=>{
			const businessTenant = GetBusinessTenant?.data?.data || null;
			if(businessTenant !== null){

				this.ActiveTenant = businessTenant;

				// Find and process tenant
				const tenant = await this.findTenantObject(businessTenant.tenant_id);
				if (tenant) {
					this.ActiveTenant = {
						...businessTenant,
						...tenant
					};
				}
			}
		}).catch(() =>{
			console.log(" No Tenant registered for this business.")
		});

		GetBusinessExtensionsList.run();

		// Fetch agent list
		GetAgentList.run();
	},

	NewTenantIdChanged: () => {
		return GetVitalTenantExtensions.run();
	},
	NewExtensionIdChanged: async () =>{
		this.ActiveAgentExtension = null;
		// find in the tenant extensions list
		const extId = inp_new_extension_id.selectedOptionValue;
		const ext = await this.findExtensionObject(extId);
		if(ext){
			this.ActiveAgentExtension =ext;
		}
	},

	UpdateTenantIdChanged: async () => {
		const selectedTenantId = inp_updateTenantId.selectedOptionValue;
		const tenant = await this.findTenantObject(selectedTenantId);

		if (tenant) {
			this.SelectedTenant = tenant;
			this.ActiveTenant = { ...this.ActiveTenant, ...tenant };
			await GetVitalTenantExtensions.run();
		}
	},

	AgentChanged: async () => {
		if (!this.ActiveBusinessId) return;

		const agent = GetAgentList.data?.data?.find(a => a.id === parseInt(inp_ext_agent_id.selectedOptionValue)) || null;
		console.log("Found Agent:", agent);

		this.ActiveAgent = agent || null;
		this.ActiveAgentExtension = null;

		if (agent) {
			try {
				if(!GetVitalTenantExtensions.data){
					GetVitalTenantExtensions.run();
				}
				this.ActiveAgentExtension = null;
				// find a similar extension to the current agent by email
				if(GetVitalTenantExtensions.data?.data){
					const ext = GetVitalTenantExtensions.data?.data.find(ex => ( ex.email == agent.platform_id)) || null
					if(ext != null){
						this.ActiveAgentExtension = ext;
					}
				}

			} catch {
				this.ActiveAgentExtension = null;
			}
			return true;
		}

		return false;
	},

	SubmitNewTenant: async () =>{
		if(!this.ActiveBusinessId){
			showAlert("Please Select the Business First","Warning");
			return false;
		}
		return CreateBusinessTenant.run().then((res)=>{
			this.ActiveTenant = null;
			GetBusinessTenant.run();//.then(()=>this.UpdateTenantIdChanged())
			return res;
		}).catch(err=>{
			showAlert("Can't create a new Tenant for now, please refresh the page and try again","error");
			return err;
		})
	},
	SubmitNewExtension: async () => {
		if (!this.ActiveAgent) return showAlert("Select an agent before adding an extension", "error");
		if (this.ActiveAgentExtension) return showAlert("The current agent already has an extension added", "error");
	},

	SubmitUpdateTenant: async () => {
		if (!this.ActiveBusinessId) return showAlert("Please select a business first", "error");

		try {
			await UpdateBusinessTenant.run();
			showAlert("Tenant updated successfully", "success");
		} catch (error) {
			console.error("Tenant update error:", error);
			showAlert(error.message, "error");
		}
	},

	SubmitUpdateExtension: async () => {
		if (!this.ActiveAgent) return showAlert("Please select an agent first", "error");
	},

	findTenantObject:async (tenant_id) =>{
		if(!GetVitalTenents?.data?.data){
			await GetVitalTenents.run()
		}
		const tenant = GetVitalTenents.data?.data?.find(t => `${tenant_id}` === `${t.tenant_id}`) || null;
		if (tenant) {
			tenant.allowed_addons = tenant.settings?.addons?.split(",") || null;
			return  tenant;
		}
		return null;
	},
	findExtensionObject:async (ext_id) =>{
		if(!GetVitalTenantExtensions?.data?.data){
			await GetVitalTenantExtensions.run()
		}
		const ext = GetVitalTenantExtensions.data?.data?.find(t => `${ext_id}` === `${t.extension_id}`) || null;
		if (ext) {
			return ext;
		}
		return null;
	},
	// Billing version (1 or 2) of the selected business; null when unknown.
	ActiveBillingVersion: () => {
		const id = inp_AzeerBusiness.selectedOptionValue;
		const business = (GetBusinessesList.data?.data?.items || []).find((b) => b.id === id);
		const version = business?.billing_version;
		return version === 1 || version === 2 ? version : null;
	},
	// Opens the minutes top-up of the business billing version.
	OpenVoipMinutes: () => {
		const version = this.ActiveBillingVersion();
		if (version === 2) return showModal(modal_addMinutesV2.name);
		if (version === 1) return showModal(topupModal.name);
		return showAlert("Billing version unknown, reload the page", "error");
	},
	// Adds a billing v2 minute add-on.
	SubmitAddMinutesV2: async () => {
		if (!(Number(inp_v2Minutes.text) > 0)) return showAlert("Minutes must be greater than 0", "error");
		if (inp_v2ExpiresAt.text && !/^\d{4}-\d{2}-\d{2}$/.test(inp_v2ExpiresAt.text)) {
			return showAlert("Expires on must be YYYY-MM-DD", "error");
		}
		try {
			const res = await AddVoipMinutesV2.run();
			closeModal(modal_addMinutesV2.name);
			showAlert(res?.message || "Minutes added", "success");
			["inp_v2Minutes", "sel_v2Payment", "inp_v2Price", "inp_v2ExpiresAt", "inp_v2Note"].forEach((w) => resetWidget(w, true));
		} catch (e) {
			showAlert(AddVoipMinutesV2.data?.message || "Failed to add minutes", "error");
		}
	},
	// Reset active data
	resetActiveData: () => {
		this.ActiveAgent = null;
		GetBusinessExtension.data = null;
		this.ActiveAgentExtension = null;
		this.ActiveBusinessId = null;
		this.ActiveTenant = null;
		this.SelectedTenant = null;
	}
};
