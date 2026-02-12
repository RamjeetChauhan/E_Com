import nodemailer from 'nodemailer'
import 'dotenv/config'

export const verifyEmail =(token, email) => {
  
    const transporter = nodemailer.createTransport({
        service:'gmail',
        auth: {
            user: process.env.MAIL_USER,
            pass: process.env.MAIL_PASS
        }
    });
    const mailConfigurations = {
        from: process.env.MAIL_USER, 
        to: email,
        subject: 'Email Verification',
         // This Would Be The Text Of EMAIL Body
         text: `Hi! There, You Have  Recently Visited  Our Website And Entered Your Email. 
         Please Follow The Given Link To Verify Your Email  http://localhost:5173/verify/${token} Thanks`
    };

   transporter.sendMail(mailConfigurations, function(error, info){
    if (error) {
        console.error("Email error:", error.message);
        return; 
    }
    console.log("Email sent successfully");
});


}
export default verifyEmail; 
