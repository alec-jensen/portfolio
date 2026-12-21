import { posts } from '$lib/server/posts';

/** The menu gets a link to the blog once there is something to read. */
export const load = () => ({ blog: posts.length > 0 });
