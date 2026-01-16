import { Worker } from 'bullmq';
import { QdrantVectorStore } from "@langchain/qdrant";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf"
import dotenv from "dotenv"

dotenv.config()
const connection = {
        host: 'localhost',
        port: 6379
}
const worker = new Worker(
    'rag-queue',
    async (job) => {
        // console.log(job.data)
        const job_data = JSON.parse(job.data)
        const loader = new PDFLoader(job_data.path)

        const docs = await loader.load()

        const embeddings = new OpenAIEmbeddings({
        model: "text-embedding-3-small",
        apiKey:process.env.OPEN_AI_API_KEY
        });
        
        console.log(process.env.OPEN_AI_API_KEY)

        const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
        url: process.env.QDRANT_URL,
        collectionName: "rag-collection",
        });
        
        await vectorStore.addDocuments(docs);
        console.log("Added")
    },
    {
    concurrency:100,
    connection:connection
    }
)

worker.on('completed', job => {
  console.log(`${job.id} has completed!`);
});