import type { NextConfig } from 'next';

const config: NextConfig = {
	// Stop `next dev` from writing its own instructions file into the project root.
	agentRules: false,
	experimental: {
		agentUpgrade: false,
	},
};

export default config;
