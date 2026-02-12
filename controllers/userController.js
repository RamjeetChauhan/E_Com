import { User } from "../models/userModel.js";
import bcrypt from "bcryptjs"
import jwt from 'jsonwebtoken'
import { verifyEmail } from "../verifyEmail/verifyEmail.js";
import {Session} from "../models/sessionModel.js"
import sendOTPMail from "../verifyEmail/sendOTPMail.js";

export const register = async(req, res) =>{
     try {
           console.log(req.body);
        const {firstName, lastName, email, password} =req.body;
        if(!firstName || !lastName || !email || !password){
           return res.status(400).json({
               success: false,
               message: 'All Fields Are Required'
          })
        }
        const user = await User.findOne({email})
        if(user){
           return res.status(400).json({
               success:false,
               message:"User Already Exists"
          })
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const newUser= await User.create({
          firstName,
          lastName,
          email,
          password: hashedPassword
        })
        const token = jwt.sign({id: newUser._id}, process.env.SECRET_KEY, {expiresIn:'10m'})
        verifyEmail(token, email )  //Send Email Here
        newUser.token = token
        await newUser.save()

        
        return res.status(201).json({
        success: true,
        message:"User Ragistered scussfully",
        user: newUser
        })
     } catch (error) {
        res.status(500).json({
        success: false,
        message: error.message
        })
     }
}
 export const verify = async(req, res)=>{
    try {
         const authHeader = req.headers.authorization
         if(!authHeader || !authHeader.startsWith("Bearer ")){
          return res.status(400).json({
               success: false,
               message: "Authorization token is missing or invalid"
          })
         }
         const token = authHeader.split(" ")[1]  // [bearer fch89er9ue8freh8]
         let decoded
         try {
          decoded = jwt.verify(token, process.env.SECRET_KEY)
         } catch (error) {
          if(error.name === "TokenExpiredError"){
               return res.status(400).json({
                    success: false,
                    message : " The ragistration token has expired"
               })
          }
          return res.status(400).json({
               success: false,
               message: " Token verification false"

          })
         }
         const user = await User.findById(decoded.id)
         if(!user){
          return res.status(400).json({
               success:false,
               message:"User Not Found"
          })
         }
         user.token = null
         user.isVerified = true
         await user.save()
         return res.status(200).json({
          success:true,
          message: " Email Verified Successfully"
         })
    } catch (error) {
         return res.status(500).json({
          success: false,
          message: error.message
         })
    }

}

 export const reVerify = async(req, res)=>{
     try {
          const {email} = req.body;
          const user = await User.findOne({email})
          if(!user){
               return res.status(400).json({
                    success: false,
                    message: "User not found"
               })
          }
           const token = jwt.sign({id: user._id}, process.env.SECRET_KEY, {expiresIn:'10m'})
        verifyEmail(token, email )  //Send Email Here
        user.token= token
        await user.save()
        return res.status(200).json({
          success: true,
          message: "Verification email sent successfully",
          token: user.token
        })
     } catch (error) {
        return res.status(500).json({
          success: false,
          message: error.message
        })  
     }
}




   export const login = async(req, res)=>{
     try {
          const {email, password} = req.body;
          if(!email || !password){
               return res.status(400).json({
                    success:false,
                    message: "All Fields Are Required"
               })
          }
          const existingUser = await User.findOne({email})
          if(!existingUser){
               return res.status(400).json({
                    success: false,
                    message: " User Not Exist"
               })
          }
          const isPasswordValid = await bcrypt.compare(password, existingUser.password) 
          if(!isPasswordValid){
               return res.status(400).json({
                    success:false,
                    message: " Invalid Credentials"
               })
          }
          if(existingUser.isVerified === false){
               return res.status(400).json({
                    success: false,
                    message: "Verify your account then login"
               })
          }
           //generate token
           const accessToken = jwt.sign({id:existingUser._id}, process.env.SECRET_KEY, {expiresIn: '10d'})
           const refreshToken = jwt.sign({id:existingUser._id}, process.env.SECRET_KEY, {expiresIn: '30d'})

           existingUser.isLoggedIn = true
           await existingUser.save()
                   
           // Checking for existing Session and deleted
           const existingSession = await Session.findOne({userId:existingUser._id})
             if(existingSession){
               await Session.deleteOne({userId:existingUser._id})
             }

             //Create a new session 
           await Session.create({userId:existingUser._id})
           return res.status(200).json({
               success:true,
               message:`welcome back ${existingUser.firstName}`,
               user:existingUser,
               accessToken,
               refreshToken
     
           })
     } catch (error) {
          res.status(500).json({
               success:false,
               message:error.message
          })
     }
   }

   //Log out controller

   export const logout = async (req, res)=>{
     try {
         const userId = req.id 
         await Session.deleteMany({userId:userId})
         await User.findByIdAndUpdate(userId, {isLoggedIn:false})
         return res.status(200).json({
          success: true,
          message: " User Logged Out Successfully"
         })
     } catch (error) {
          return res.status(400).json({
               success:false,
               message: error.message
          })
          
     }
   }
     

   // Forget Password


export const forgotPassword = async(req, res)=>{
      try {
          const {email} = req.body;
          const user = await User.findOne({email})
          if(!user){
               return res.status(400).json({
                  success: false,
                  message: "User not found"  
               })
          }
          const otp = Math.floor(100000 + math.random()*9000000).toString();
          const otpExpiry = new Date(Date.now+10*60*1000) //10 mins
          user.otp = otp
          user.otpExpiry = otpExpiry;
          await user.save()
          await sendOTPMail(otp, email)
          return res.status(200).json({
               success:false,
               message:"Otp sent to email successfully"
          })
     } catch (error) {
          return res.status(500).json({
               success: false,
               message: error.mesage
          })
          
      }
}

  //verify otp 
   export const verifyOTP = async(req,res)=>{
     try {
        const {otp}  = req.bdy;
        const email = req.params.email
        if(!otp){
          return res.status(400).json({
               success: false,
               message:"Otp is required"
          })
        }
        const user = await User.findOne({email})
        if(!user){
          return res.status(400).json({
               success:false,
               message:"User not found"
          })
        }
        if(!user.otp || !user.otpExpiry){
          return res.status(400).json({
               success:false,
               message: "Otp is not henerated or already verified"
          })
        }
        if(user.otpExpiry < new Date()){
          return res.status(400).json({
               success:false,
               message: "Otp has expired please request a new one"
          })
        }
        if(otp !== user.otp){
          return res.status(400).json({
               success:false,
               message: "Otp is invalid"
          })
        }
        user.otp = null
        user.otpExpiry = null
        await user.save()
        return res.status(200).json({
          success:false,
          message: "Otp verified successfully"
        })
     } catch (error) {
        return res.status(500).json({
          success:false,
          message:error.message
        })  
     }
  }

    //Change Password controller
    export const changePassword = async(req,res)=>{
     try {
          const {newPassword, conformPassword}= req.body;
          const {email} = req.params
          const user = await User.findOne({email})
          if(!user){
             return res.status(400).json({
          success:false,
          message:"User is not found"
          })  
          }
          if(!newPassword || !conformPassword){
               return res.status(400).json({
                    success:false,
                    message:"All fields are required"
               })
          }
          if(newPassword !== conformPassword){
               return res.status(400).json({
                  success:false,
                  message:"Password do not match" 
               })
          }
          const hashedPassword =await bcrypt.hash(newPassword,10)
          user.password = hashedPassword
          await user.save()
          return res.status(400).json({
               success: false,
               message:"Password have changed successfully"
          })
     } catch (error) {
        return res.status(500).json({
          success:false,
          message:error.message
        })    
     }
    }

   //all user get controller like only admin can do this 
    export const allUser = async(__,res)=>{
     try {
        const users = await User.find() 
        return res.status(200).json({
          success:true,
          users
        }) 
     } catch (error) {
          return res.status(500).json({
               success:false,
               message:error.message
          })
     }
    }

    export const getUserById = async(req, res)=>{
     try {
         const {userId} = req.params ;    //extract userId from request params
         const user = await User.findById(userId).select("-password -otp -otpExpiry -token")
         if(!user){
          return res.status(400).json({
               success:false,
               message:"User not found"
          })
         }
         res.status(200).json({
          success:true,
          user,
         })
     } catch (error) {
        return res.status(500).json({
          success:false,
          message:error.message
        })  
     }
    }
    