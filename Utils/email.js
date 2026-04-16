import nodemailer from "nodemailer";



export const sendEmail = async (to, subject, htmlContent) => {

    try {
        
        console.log("📧 Email Debug - Sending to:", to);
        console.log("📧 Email Debug - Subject:", subject);
        console.log("📧 Email Debug - EMAIL_USER configured:", !!process.env.EMAIL_USER);
        console.log("📧 Email Debug - EMAIL_PASS configured:", !!process.env.EMAIL_PASS);

        const transporter = nodemailer.createTransport({

            service: "gmail", // or SMTP provider

            auth: {

                user: process.env.EMAIL_USER, // your email

                pass: process.env.EMAIL_PASS  // app password

            }

        });



        const mailOptions = {

            from: `"FitTrack" <${process.env.EMAIL_USER}>`,

            to,

            subject,

            html: htmlContent

        };



        await transporter.sendMail(mailOptions);

        console.log("✅ Email sent successfully!");

    } catch (error) {

        console.error("❌ Error sending email:", error.message);

    }

};

