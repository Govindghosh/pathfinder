import "dotenv/config";
import express from "express";
import { findBridgeSkills, recommendRoles } from "./queries.js";
import { verifyConnection } from "./connection.js";

const app=express();
app.disable("x-powered-by");
app.use(express.json({limit:"32kb"}));
app.use((req,res,next)=>{
  const allowed=process.env.WEB_ORIGIN;
  if(allowed){res.setHeader("Access-Control-Allow-Origin",allowed);res.setHeader("Vary","Origin");}
  if(req.method==="OPTIONS") return res.sendStatus(204);
  next();
});
app.get("/api/health",async(_req,res)=>{try{await verifyConnection();res.json({status:"ok"})}catch{res.status(503).json({status:"unavailable",message:"The career graph is temporarily unavailable. Please try again shortly."})}});
app.get("/api/paths",async(req,res)=>{try{const search=typeof req.query.search==="string"?req.query.search.slice(0,80):"";res.json({data:await recommendRoles("demo-user",search),source:"cognodb"})}catch(error){console.error("paths query failed",error);res.status(503).json({error:"GRAPH_UNAVAILABLE",message:"We could not reach the career graph. Your data is safe; please retry."})}});
app.get("/api/bridges",async(_req,res)=>{try{res.json({data:await findBridgeSkills("demo-user")})}catch(error){console.error("bridge query failed",error);res.status(503).json({error:"GRAPH_UNAVAILABLE",message:"Bridge skills are temporarily unavailable."})}});
app.listen(Number(process.env.PORT??3001),()=>console.log(`API listening on ${process.env.PORT??3001}`));
