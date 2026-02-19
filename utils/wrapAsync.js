module.exports = (fn) => {
    return (req, res, next) => { // this function associates the fn function 
        fn(req, res, next).catch(next) 
    }
}