
const { registerUser } = require("../../controllers/authController");
const User = require("../../models/User");

jest.mock("../../models/User");

describe("Auth Controller Unit Tests", () => {
    let req;
    let res;

    beforeEach(() => {
        jest.clearAllMocks();

        req = {
            body: {
                name: "Test Customer",
                email: "test@example.com",
                password: "Password123!"
            }
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
    });

    test("Registration should return 500 when database creation fails", async () => {
        User.findOne.mockResolvedValue(null);

        User.create.mockRejectedValue(
            new Error("Database connection failed")
        );

        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => {});

        await registerUser(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Server error during registration"
        });

        consoleError.mockRestore();
    });

    test("Registration should return 409 when database reports duplicate key", async () => {
    User.findOne.mockResolvedValue(null);

    User.create.mockRejectedValue(
        Object.assign(new Error("Duplicate key"), { code: 11000 })
    );

    await registerUser(req, res);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Email is already registered"
    });
});
});
