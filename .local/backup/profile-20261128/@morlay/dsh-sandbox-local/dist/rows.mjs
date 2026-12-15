// src/rows.ts
function sandboxRows() {
	return [
		{
			id: "sandbox",
			disabled: true
		},
		{
			id: "fs-sandbox",
			disabled: true
		},
		{ insert: [{
			id: "sandbox-local",
			name: "@morlay/dsh-sandbox-local"
		}] }
	];
}
export { sandboxRows };
