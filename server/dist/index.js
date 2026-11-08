import { app } from "./app";
import { config } from "./config";
// Entry point: `npm run dev` runs this file.
app.listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`);
});
