describe('NoExternalNetworkGuard (jest setup)', () => {
	it('blocks external fetch calls', async () => {
		await expect(fetch('https://api.openai.com/v1/models')).rejects.toThrow(
			'External network access is blocked in tests',
		);
	});
});
