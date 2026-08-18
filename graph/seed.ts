import "dotenv/config";
import { closeDriver, getDriver } from "./connection.js";

const skills=["HTML","CSS","JavaScript","TypeScript","React","Node.js","GraphQL","System design","Product analytics","Design systems","Web performance","Technical writing","Public speaking","Cypher","Graph modeling","Accessibility","Testing","Cloud architecture","Developer experience","Data visualization"];
const roles=[
  {title:"Product Engineer",salary:"₹18–32L",demand:"High",skills:["React","TypeScript","System design","Product analytics"]},
  {title:"Frontend Architect",salary:"₹22–38L",demand:"High",skills:["React","TypeScript","Design systems","Web performance"]},
  {title:"Developer Advocate",salary:"₹16–28L",demand:"Growing",skills:["JavaScript","Technical writing","Public speaking"]},
  {title:"Graph Application Engineer",salary:"₹20–36L",demand:"Growing",skills:["Node.js","Cypher","Graph modeling","System design"]},
  {title:"Design Systems Engineer",salary:"₹18–34L",demand:"High",skills:["React","TypeScript","Design systems","Accessibility"]},
  {title:"Developer Experience Engineer",salary:"₹20–35L",demand:"Growing",skills:["Node.js","Technical writing","Developer experience","Testing"]},
  {title:"Data Visualization Engineer",salary:"₹17–31L",demand:"High",skills:["JavaScript","React","Data visualization","Product analytics"]},
  {title:"Cloud Platform Engineer",salary:"₹24–42L",demand:"High",skills:["Node.js","System design","Cloud architecture","Testing"]}
];
const related=[["HTML","Accessibility"],["CSS","Design systems"],["JavaScript","TypeScript"],["JavaScript","Data visualization"],["TypeScript","React"],["TypeScript","Testing"],["React","Design systems"],["React","Product analytics"],["Node.js","System design"],["Node.js","Developer experience"],["GraphQL","Graph modeling"],["Cypher","Graph modeling"],["Technical writing","Public speaking"],["Technical writing","Developer experience"],["Web performance","System design"],["System design","Cloud architecture"]];
const resources=[
  {title:"Cypher in 30 Minutes",url:"https://neo4j.com/docs/getting-started/cypher/",skill:"Cypher",minutes:30},
  {title:"Web Accessibility Fundamentals",url:"https://web.dev/learn/accessibility/",skill:"Accessibility",minutes:120},
  {title:"TypeScript Handbook",url:"https://www.typescriptlang.org/docs/handbook/intro.html",skill:"TypeScript",minutes:180},
  {title:"System Design Primer",url:"https://github.com/donnemartin/system-design-primer",skill:"System design",minutes:240},
  {title:"Testing JavaScript",url:"https://web.dev/learn/testing/",skill:"Testing",minutes:150}
];

async function seed(){
 const session=getDriver().session();
 try{
  await session.run("CREATE CONSTRAINT skill_name IF NOT EXISTS FOR (s:Skill) REQUIRE s.name IS UNIQUE");
  await session.run("CREATE CONSTRAINT role_title IF NOT EXISTS FOR (r:Role) REQUIRE r.title IS UNIQUE");
  await session.run("CREATE CONSTRAINT person_id IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE");
  await session.run("CREATE CONSTRAINT resource_url IF NOT EXISTS FOR (r:LearningResource) REQUIRE r.url IS UNIQUE");
  await session.executeWrite(async tx=>{
  await tx.run("UNWIND $skills AS name MERGE (:Skill {name:name})",{skills});
  await tx.run("UNWIND $roles AS row MERGE (r:Role {title:row.title}) SET r.salary=row.salary,r.demand=row.demand WITH r,row UNWIND row.skills AS name MATCH (s:Skill {name:name}) MERGE (r)-[:REQUIRES]->(s)",{roles});
  await tx.run("UNWIND $pairs AS pair MATCH (a:Skill {name:pair[0]}),(b:Skill {name:pair[1]}) MERGE (a)-[:RELATED_TO]->(b)",{pairs:related});
  await tx.run("UNWIND $resources AS row MATCH (s:Skill {name:row.skill}) MERGE (r:LearningResource {url:row.url}) SET r.title=row.title,r.minutes=row.minutes MERGE (r)-[:TEACHES]->(s)",{resources});
  await tx.run("MERGE (p:Person {id:$id}) SET p.name=$name WITH p UNWIND $skills AS row MATCH (s:Skill {name:row.name}) MERGE (p)-[h:HAS_SKILL]->(s) SET h.level=row.level",{id:"demo-user",name:"Govind",skills:[{name:"HTML",level:95},{name:"CSS",level:92},{name:"JavaScript",level:88},{name:"React",level:82},{name:"TypeScript",level:74},{name:"Node.js",level:64}]});
  }); console.log("Seed complete: Pathfinder demo graph is ready.");}finally{await session.close();await closeDriver();}
}
seed().catch(error=>{console.error("Seed failed:",error instanceof Error?error.message:error);process.exitCode=1});
