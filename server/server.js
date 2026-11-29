// Minimal secure backend starter. Add your AI provider and Firebase Admin credentials
// as environment variables; never put secrets in public/index.html.
import express from "express";
import cors from "cors";
const app=express();
app.use(cors({origin:process.env.ALLOWED_ORIGIN||"http://localhost:3000"}));
app.use(express.json({limit:"12mb"}));
app.post("/api/generate",async(req,res)=>{
  const {topic,style,extra,language,image}=req.body||{};
  if(!topic && !image) return res.status(400).json({error:"topic or image is required"});
  // TODO: Call a vision-capable AI model here using a server-side API key.
  // TODO: Validate image MIME/size, authenticate user, add rate limits.
  return res.status(501).json({error:"AI provider not configured yet. Add a secure vision model integration."});
});
app.get("/health",(_,res)=>res.json({ok:true}));
const port=process.env.PORT||3000;app.listen(port,()=>console.log(`Creator Studio server on ${port}`));
