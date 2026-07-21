// Every successful response follows the same shape:
// { success: true, message, data }
// A consistent envelope means the frontend's axios layer can handle every
// response the same way instead of guessing each endpoint's shape.
class ApiResponse {
  constructor(statusCode, message, data = null) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
  }
}

module.exports = ApiResponse;