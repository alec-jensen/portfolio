/** 2027-01-31 becomes January 31, 2027, whatever the reader's time zone. */
export const readable = (date: string) =>
	new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		timeZone: 'UTC'
	});
