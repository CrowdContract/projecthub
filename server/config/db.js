import mongoose from "mongoose";

export const connectDB= async()=>{
    mongoose.connect(process.env.MONGO_URI,{
        dbName:"project_management_system"
    }). then (()=>{
        console.log("connected to db");
    })
    .catch((err)=>{
        console.log("db connection failed", err);
    });
};