export default {
	discardUpdatedRow(currentIndex){
		if(tbl_data.updatedRowIndices.includes(currentIndex)){
			tbl_data.updatedRowIndices[currentIndex]=true
		}
	},
	search(){
		resetWidget(tbl_data);
		Accounts_List.run();

	}
};
