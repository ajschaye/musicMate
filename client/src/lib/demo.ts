/** True in the public web demo, which plays sample music and has no server. */
export const isDemo = import.meta.env.VITE_DEMO_MODE === "true";

/** The example shown in the welcome message and the message box. */
export const examplePrompt = isDemo ? "Play Night Ferry" : "Play Taylor Swift";
