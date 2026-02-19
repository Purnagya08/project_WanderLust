if (process.env.NODE_ENV != "production") {
	require('dotenv').config();
}
// process.env.secret // way for accessing the env file secret keys through this process 

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

//for router object
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

const dbUrl = process.env.ATLASDB_URL;

main()
	.then(() => { console.log("Connected to DB"); })
	.catch(err => console.log(err));

async function main() {
	await mongoose.connect(dbUrl);
};

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));

const store = new MongoStore({
	mongoUrl: dbUrl,
	crypto: {
		secret: process.env.SECRET,
	},
	touchAfter: 24 * 3600,
});

store.on("error", (err) => {
	console.log("Error in mongo session store", err);
});

const sessionOptions = {
	store,
	secret: process.env.SECRET,
	resave: false,
	saveUninitialized: true,
	cookie: {
		expires: Date.now() + 1000 * 60 * 60 * 24 * 3, // in miliseconds and it is for 3 days 
		maxAge: 1000 * 60 * 60 * 24 * 3,
		httpOnly: true
	},
};

// app.get("/", (req, res) => {
//   	res.send("Root Route");
// });

//Middlewares
app.use(session(sessionOptions));
app.use(flash()); // flash is always used before the main routes

app.use(passport.initialize());
app.use(passport.session());
passport.use(
	new LocalStrategy(
		{ usernameField: "email" },
		User.authenticate()
	)
);

passport.serializeUser(User.serializeUser()); // to store the info of the user into the session
passport.deserializeUser(User.deserializeUser()); // to remove the info of the user after the user session is timed out finished

app.use((req, res, next) => { // middleware for flash
	res.locals.success = req.flash("success");
	res.locals.error = req.flash("error");
	res.locals.currUser = req.user;
	next();
});

// using router object 
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

app.use((req, res, next) => {
	next(new ExpressError(404, "Page not found"));
});

app.use((err, req, res, next) => {
	let { statusCode = 500, message = "Something went wrong" } = err;
	res.status(statusCode).render("error.ejs", { message });
	//res.status(statusCode).send(message);
});

app.listen(8080, () => {
	console.log("Server is responding");
});