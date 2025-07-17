const mongoose = require("mongoose");
const path = require('path');
require('dotenv').config();
const configPath = process.env.CONFIG_PATH;

const config = require(configPath);

    const connect = async () => {
        try{
            const options = {
                useNewUrlParser: true,
            };

            const connection = await mongoose.connect(`mongodb+srv://${config.db.connection_string}/${config.db.name}?retryWrites=true&w=majority&appName=Cluster0`, options);
            if (connection)
            console.log('Database connection successful');
        } catch (err){
            console.log("Error while connecting to db");
            console.log(err);
        }
    };

    module.exports = {
        connect,
    };