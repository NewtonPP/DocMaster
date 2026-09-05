import express, { json } from "express"
import cors from"cors"
import dotenv from "dotenv"
import multer from "multer"
import fs from "fs"
import { Queue } from 'bullmq';
import { QdrantVectorStore } from "@langchain/qdrant";
import { OpenAIEmbeddings } from "@langchain/openai";
import OpenAI from "openai"

dotenv.config()
const app = express()

const Worker_Queue = new Queue('rag-queue', {connection:{
    host: 'localhost',
    port: 6379
}});

app.use(cors())


const isUploads = (req, res, next) => {
    if (!fs.existsSync('uploads')){
        fs.mkdirSync("uploads")
    }
    next()
}

const storage = multer.diskStorage(
    {
    destination: function( req, file,cb){
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb)  {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, uniqueSuffix + '-' + file.originalname)
    }
}
)


const upload = multer({storage})

const PORT = process.env.PORT

app.listen(PORT, () => {
    console.log("Server Listening at port", process.env.PORT)
})


app.post("/file/upload",isUploads, upload.single('pdf'), async (req, res) => {
    try {
        const file_data = JSON.stringify({
        filename: req.file.originalname,
        destination: req.file.destination,
        path: req.file.path
        })
        await Worker_Queue.add('file', file_data)

        return res.status(202).json({
            message: "File queued for indexing",
            filename: req.file.originalname
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({ message: "Failed to queue file" })
    }
})


app.get("/chat", async (req, res) => {
    const user_query = req.query.message


    const embeddings = new OpenAIEmbeddings({
    model: "text-embedding-3-small",
    apiKey:process.env.OPEN_AI_API_KEY
    });
    
    const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
    url: process.env.QDRANT_URL,
    collectionName: "rag-collection",
    });
    
    const similar_docs = await vectorStore.similaritySearch(user_query)


    const open_ai_client = new OpenAI({
        apiKey: process.env.OPEN_AI_API_KEY
    })

    const SYSTEM_PROMPT = `
    You are an AI agent that replies to user queries based on the context given.
    context: ${JSON.stringify(similar_docs)}
    `
    const response = await open_ai_client.chat.completions.create({
        model:"gpt-4",
        messages:[
            {
                role:'system', content:SYSTEM_PROMPT
            },
            {
                role:'user', content:user_query
            }
        ]
    })

    const final_answer = response.choices[0].message.content

    return res.json({message:final_answer})


})