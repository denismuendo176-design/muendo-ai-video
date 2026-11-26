import express from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const COMFY_URL = (process.env.COMFY_URL || "http://127.0.0.1:8188").replace(/\/$/, "");
const CLIENT_ID = crypto.randomUUID();
const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname).slice(0,8)}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = file.fieldname === "video"
      ? ["video/mp4","video/quicktime","video/webm"].includes(file.mimetype)
      : ["image/png","image/jpeg","image/webp"].includes(file.mimetype);
    cb(ok ? null : new Error("Unsupported file type."), ok);
  }
});

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json({limit:"2mb"}));

async function comfy(pathname, options={}) {
  const response = await fetch(`${COMFY_URL}${pathname}`, options);
  if (!response.ok) throw new Error(`AI server returned ${response.status}`);
  return response;
}
app.get("/api/status", async (_req,res) => {
  try {
    await comfy("/system_stats");
    res.json({connected:true, message:"ComfyUI is reachable."});
  } catch {
    res.json({connected:false, message:"AI engine not connected. The website works, but generation needs a ComfyUI server."});
  }
});

app.post("/api/generate", upload.fields([{name:"video",maxCount:1},{name:"character",maxCount:1}]), async (req,res) => {
  const video = req.files?.video?.[0];
  const character = req.files?.character?.[0];
  if (!video || !character) return res.status(400).json({error:"Upload both a video and a character image."});
  const workflowPath = path.join(__dirname,"workflows","character_replace_api.json");
  if (!fs.existsSync(workflowPath)) return res.status(503).json({error:"Workflow template is missing. Add a ComfyUI API workflow to workflows/character_replace_api.json. See README."});
  try {
    // Upload inputs to ComfyUI's input folder.
    const videoData = new FormData();
    videoData.append("image", new Blob([fs.readFileSync(video.path)]), video.filename);
    videoData.append("type","input");
    const videoUpload = await comfy("/upload/image",{method:"POST",body:videoData});
    const videoInfo = await videoUpload.json();

    const imageData = new FormData();
    imageData.append("image", new Blob([fs.readFileSync(character.path)]), character.filename);
    imageData.append("type","input");
    const imageUpload = await comfy("/upload/image",{method:"POST",body:imageData});
    const imageInfo = await imageUpload.json();

    const workflow = JSON.parse(fs.readFileSync(workflowPath,"utf8"));
    // Replace these exact placeholder strings in the imported API workflow.
    const replace = (obj) => {
      if (Array.isArray(obj)) return obj.map(replace);
      if (obj && typeof obj === "object") return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,replace(v)]));
      if (obj === "__SOURCE_VIDEO__") return videoInfo.name;
      if (obj === "__CHARACTER_IMAGE__") return imageInfo.name;
      return obj;
    };
    const prompt = replace(workflow);
    const queued = await comfy("/prompt",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({prompt,client_id:CLIENT_ID})
    });
    const result = await queued.json();
    res.json({queued:true,promptId:result.prompt_id,message:"Job sent to ComfyUI. Check its queue and output folder for the result."});
  } catch (e) {
    res.status(502).json({error:`Could not submit the job: ${e.message}`});
  }
});

app.use((err,_req,res,_next)=>{
  res.status(400).json({error:err.message || "Upload failed."});
});
app.listen(PORT,()=>console.log(`MU3NDO AI Video running at http://localhost:${PORT}`));
