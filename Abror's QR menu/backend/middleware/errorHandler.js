function errorHandler(err, req, res, next){
  console.error(err);
  const isMulterSize = err && err.code === "LIMIT_FILE_SIZE";
  res.status(isMulterSize ? 400 : (err.status || 500)).json({
    success:false,
    error:isMulterSize ? "Rasm hajmi 2MB dan oshmasligi kerak" : (err.message || "Server xatosi"),
    statusCode:isMulterSize ? 400 : (err.status || 500)
  });
}
module.exports = errorHandler;
