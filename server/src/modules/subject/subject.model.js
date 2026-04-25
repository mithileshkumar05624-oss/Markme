// subject.model.js
import mongoose from "mongoose";

const subjectSchema=new mongoose.Schema({
    name:{
        type: String,
        required: true,
        trim: true,
    },
    code:{
        type: String,
        unique: true,
        sparse: true,
        uppercase: true,
        trim: true,
    }
});

export default mongoose.model("Subject",subjectSchema);