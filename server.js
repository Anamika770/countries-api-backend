const express = require("express");
const cors = require("cors");
const path = require('path');
const { log } = require("console");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("dist"));

const cache = new Map()
const CACHE_TTL = 10 * 60 * 1000 // 5 minutes

function setCache(key, data){
  cache.set(key, {
    data,
    expiry: Date.now() + CACHE_TTL
  })
}

function getCache(key){
  const cached = cache.get(key)
  if(!cached) return null
  if(Date.now() > cached.expiry){
    cache.delete(key)
    return null
  }
  return cached.data
}

app.get("/api/countries", async (req, res) => {
  const cached = getCache('countries')
  if (cached) {
    console.log("Serving /api/countries from cache (Map)");
    return res.json(cached)
  }
  try {
    const response = await fetch("https://www.apicountries.com/countries");
    const data = await response.json();
    res.json(data);
    setCache('countries', data)
  } catch (error) {
    console.error("Error fetching countries", error);
    res.status(500);
  }
});


app.get("/api/name/:name", async (req, res) => {
  const countryName = req.params.name;            
  const encodedName = encodeURIComponent(countryName);    
  const cached = getCache(`name/${countryName}`)
  if (cached) {
    console.log(`Serving /api/name/${countryName} from cache (Map)"`);
    return res.json(cached)
  }
  try {
    const response = await fetch(
      `https://www.apicountries.com/name/${countryName}`
    );
    const data = await response.json();
    setCache(`name/${countryName}`,data)
    res.json(data);
  } catch (err) {
    console.error("Error fetching country:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get('/api/borders/:name',async(req,res)=>{
  const countryName = encodeURIComponent(req.params.name)
  const cached = getCache(`borders/${countryName}`)
  if (cached) {
    console.log(`Serving /api/borders/${countryName} from cache (Map)`);
    return res.json(cached)
  }
  try{
    console.log(countryName)
    const response = await fetch(`https://www.apicountries.com/borders/${countryName}`)
    const data = await response.json()
    setCache(`borders/${countryName}`, data)
    res.json(data)
  }
  catch(err){ 
    console.log("Error fetching country:", err)
    res.status(500).json({error: "Something went wrong" })
  }
})

// ------------------- FRONTEND -------------------
const frontendPath = path.join(__dirname, "dist");
app.use(express.static(frontendPath));

app.use((req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

// ------------------- START SERVER -------------------
app.listen(3000, () => {
  console.log("server is running at port 3000");
});