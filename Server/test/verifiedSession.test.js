const {test}=require("node:test");const assert=require("node:assert/strict");
const jwt=require("jsonwebtoken");const authorization=require("../src/middleware/authorization").createAuthorization(async () => {});const jwtGenerator=require("../src/utils/jwtGenerator");
test("protected API rejects pre-verification sessions but accepts verified sessions",async()=>{
 const previous=process.env.JWTSECRET;process.env.JWTSECRET="unit-test-secret-never-used-in-production";
 try{
  let passed=false;const response={status(code){this.code=code;return this;},json(body){this.body=body;}};
  authorization({header:()=>jwt.sign({user:7},process.env.JWTSECRET)},response,()=>{passed=true});
  assert.equal(response.code,401);assert.equal(passed,false);
  const req={header:()=>jwtGenerator(7)};await authorization(req,response,()=>{passed=true});
  assert.equal(passed,true);assert.equal(req.authUserId,7);
 }finally{if(previous===undefined)delete process.env.JWTSECRET;else process.env.JWTSECRET=previous;}
});
test("a verified JWT cannot bypass revoked access, but account deletion stays available", async () => {
 const previous=process.env.JWTSECRET; process.env.JWTSECRET="unit-only-guardian-secret";
 try {
  const gate=require("../src/middleware/authorization").createAuthorization(async()=>{throw Object.assign(Error("Autorización revocada"),{code:"GUARDIAN_REQUIRED",status:428});});
  const response={status(code){this.code=code;return this;},json(body){this.body=body;}};
  let passed=false;
  const req={header:()=>jwtGenerator(7),method:"POST",baseUrl:"/posts",path:"/"};
  await gate(req,response,()=>{passed=true});
  assert.equal(response.code,428); assert.equal(response.body.code,"GUARDIAN_REQUIRED"); assert.equal(passed,false);
  await gate({...req,method:"DELETE",baseUrl:"/users",path:"/me"},response,()=>{passed=true});
  assert.equal(passed,true);
 } finally { if(previous===undefined)delete process.env.JWTSECRET; else process.env.JWTSECRET=previous; }
});
