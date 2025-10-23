const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const _ = require("lodash");
const keys = require("../config/keys");
const getConfigs = require("../config/getConfigs");
const passport = require("passport");
const uniqueRandom = require("unique-random");
const rand = uniqueRandom(10000000, 99999999);

// Load User model
const User = require("../models/User");
const Award = require("../models/Award");

// Load validation helper to validate all received fields
const validateRegistrationForm = require("../validation/validationHelper");

// Load helper for creating correct query to save user to DB
const queryCreator = require("../commonHelpers/queryCreator");

const filterParser = require("../commonHelpers/filterParser");
const Post = require("../models/Post");


// Controller for creating user and saving to DB
exports.createUser = (req, res, next) => {
  console.log('Request body:', req.body);
  // Clone query object, because validator module mutates req.body, adding other fields to object
  const initialQuery = _.cloneDeep(req.body);

  // Check Validation
  const { errors, isValid } = validateRegistrationForm(req.body);
  console.log('Validation errors:', errors);

  if (!isValid) {
    return res.status(400).json(errors);
  }

  // перевірка логіна та емейлу 


  User.findOne({
    $or: [{ email: req.body.email }, { login: req.body.login }],
  })
    .then((user) => {
      if (user) {
        if (user.email === req.body.email) {
          return res
            .status(400)
            // .json({ 
            //   exists: true,
            //   message: `Email ${user.email} already exists"` });
            .json({ message: `Email ${user.email} already exists"` });
        }

        if (user.login === req.body.login) {
          return res
            .status(400)
            // .json({ 
            //   exists: true,
            //   message: `Login ${user.login} already exists` });
            .json({ message: `Login ${user.login} already exists` });
        }
      }

      // Create query object for user for saving him to DB
      const newUser = new User(queryCreator(initialQuery));
      console.log('Перевірка к-чи існує користувач', newUser)

      bcrypt.genSalt(10, (err, salt) => {
        bcrypt.hash(newUser.password, salt, (err, hash) => {
          if (err) {
            res
              .status(400)
              .json({ message: `Error happened on server: ${err}` });

            return;
          }

          newUser.password = hash;
          newUser
            .save()
            .then((user) => res.json(user))
            .catch((err) =>
              res.status(400).json({
                message: `Error happened on server: "${err}" `,
              }),
            );
        });
      });
    })
    .catch((err) =>
      res.status(400).json({
        message: `Error happened on server: "${err}" `,
      }),
    );
};

// Controller for user login
exports.loginUser = async (req, res, next) => {
  console.log('Login controller called'); // Цей лог повинен з'явитися
  const { errors, isValid } = validateRegistrationForm(req.body);


  // Check Validation
  if (!isValid) {
    return res.status(400).json(errors);
  }

  const loginOrEmail = req.body.loginOrEmail;
  const password = req.body.password;
  const configs = await getConfigs();

  // Find user by email
  User.findOne({
    $or: [{ email: loginOrEmail }, { login: loginOrEmail }],
  })
    .then((user) => {
      // Check for user
      if (!user) {
        errors.loginOrEmail = "User not found";
        console.log('User not found:', loginOrEmail); // Додайте цей лог

        return res.status(404).json(errors);
      }
      console.log(user)

      // Check Password
      bcrypt.compare(password, user.password).then((isMatch) => {
        if (isMatch) {
          // User Matched
          const payload = {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            isAdmin: user.isAdmin,
          }; // Create JWT Payload

          // Sign Token
          jwt.sign(
            payload,
            keys.secretOrKey,
            { expiresIn: 36000 },
            (err, token) => {
              console.log('Generated Token:', token); // Додайте цей лог

              res.json({
                success: true,
                token: "Bearer " + token,
                id: user.id // додала строчку до коду на бекенді 
              });
            },
          );
        } else {
          errors.password = "Password incorrect";
          return res.status(400).json(errors);
        }
      });
    })
    .catch((err) =>
      res.status(400).json({
        message: `Error happened on server: "${err}" `,
      }),
    );
};


// Controller for editing user personal info
exports.editUserInfo = (req, res) => {
  // Clone query object, because validator module mutates req.body, adding other fields to object
  const initialQuery = _.cloneDeep(req.body);

  // Check Validation
  const { errors, isValid } = validateRegistrationForm(req.body);

  if (!isValid) {
    return res.status(400).json(errors);
  }

  User.findOne({ _id: req.user.id })
    .then((user) => {
      if (!user) {
        errors.id = "User not found";
        return res.status(404).json(errors);
      }

      const currentEmail = user.email;
      const currentLogin = user.login;
      let newEmail;
      let newLogin;

      if (req.body.email) {
        newEmail = req.body.email;

        if (currentEmail !== newEmail) {
          User.findOne({ email: newEmail }).then((user) => {
            if (user) {
              errors.email = `Email ${newEmail} is already exists`;
              res.status(400).json(errors);
              return;
            }
          });
        }
      }

      if (req.body.login) {
        newLogin = req.body.login;

        if (currentLogin !== newLogin) {
          User.findOne({ login: newLogin }).then((user) => {
            if (user) {
              errors.login = `Login ${newLogin} is already exists`;
              res.status(400).json(errors);
              return;
            }
          });
        }
      }

      // Create query object for user for saving him to DB
      const updatedUser = queryCreator(initialQuery);

      User.findOneAndUpdate(
        { _id: req.user.id },
        { $set: updatedUser },
        { new: true },
      )
        .then((user) => res.json(user))
        .catch((err) =>
          res.status(400).json({
            message: `Error happened on server: "${err}" `,
          }),
        );
    })
    .catch((err) =>
      res.status(400).json({
        message: `Error happened on server:"${err}" `,
      }),
    );
};

// Controller for editing user password
exports.updatePassword = (req, res) => {
  // Check Validation
  const { errors, isValid } = validateRegistrationForm(req.body);

  if (!isValid) {
    return res.status(400).json(errors);
  }

  // find our user by ID
  User.findOne({ _id: req.user.id }, (err, user) => {
    let oldPassword = req.body.password;

    user.comparePassword(oldPassword, function (err, isMatch) {
      if (!isMatch) {
        errors.password = "Password does not match";
        res.json(errors);
      } else {
        let newPassword = req.body.newPassword;

        bcrypt.genSalt(10, (err, salt) => {
          bcrypt.hash(newPassword, salt, (err, hash) => {
            if (err) throw err;
            newPassword = hash;
            User.findOneAndUpdate(
              { _id: req.user.id },
              {
                $set: {
                  password: newPassword,
                },
              },
              { new: true },
            )
              .then((user) => {
                res.json({
                  message: "Password successfully changed",
                  user: user,
                });
              })
              .catch((err) =>
                res.status(400).json({
                  message: `Error happened on server: "${err}" `,
                }),
              );
          });
        });
      }
    });
  });
};

// Controller for getting existing user
exports.getUserById = (req, res) => {
  User.findOne({ _id: req.params.id })
    .select("-login -password")
    .populate("awards")
    .populate("followedBy", "firstName lastName email avatarUrl")
    .populate("followers", "firstName lastName email avatarUrl")

        .then((user) => {
      if (!user) {
        return res.status(404).json({
          message: `User with id "${req.params.id}" is not found.`,
        });
      } else {
        res.json(user);
      }
    })
    .catch((err) =>
      res.status(400).json({
        message: `Error happened on server: "${err}" `,
      }),
    );
};

// функція follow


exports.addUserToFollowers = async (req, res, next) => {
  if (req.params.userId === req.user.id) {
    res.status(400).json({
      message: `You can not add yourself to the followers list`,
    });
    return;
  }

  let userToAdd;
  try {
    userToAdd = await User.findOne({ _id: req.params.userId });
  } catch (err) {
    res.status(400).json({
      message: `Error happened on server: "${err}" `,
    });
  }

  if (!userToAdd) {
    res.status(404).json({
      message: `User with id "${req.params.userId}" is not found.`,
    });
  } else {
    User.findOne({ _id: req.user.id })
      .then((user) => {
        if (user.followers.includes(req.params.userId)) {
          res.status(400).json({
            message: `User with _id "${req.params.userId}" already present in your followers list.`,
          });

          return;
        }

        userToAdd.followedBy = userToAdd.followedBy.concat(req.user.id);
        const updatedUserToAdd = queryCreator(userToAdd);

        User.findOneAndUpdate(
          { _id: req.params.userId },
          { $set: updatedUserToAdd },
          { new: true },
        ).catch((err) =>
          res.status(400).json({
            message: `Error happened on server: "${err}" `,
          }),
        );

        user.followers = user.followers.concat(req.params.userId);
        const updatedUser = queryCreator(user);

        User.findOneAndUpdate(
          { _id: req.user.id },
          { $set: updatedUser },
          { new: true },
        )
          .populate("awards")
          .populate("followedBy", "firstName lastName email avatarUrl")
          .populate("followers", "firstName lastName email avatarUrl")
          .then((user) => res.json(user))
          .catch((err) =>
            res.status(400).json({
              message: `Error happened on server: "${err}" `,
            }),
          );
      })
      .catch((err) =>
        res.status(400).json({
          message: `Error happened on server: "${err}" `,
        }),
      );
  }
};

exports.deleteUserFromFollowers = async (req, res, next) => {
  let userToDelete;

  try {
    userToDelete = await User.findOne({ _id: req.params.userId });
  } catch (err) {
    res.status(400).json({
      message: `Error happened on server: "${err}" `,
    });
  }

  if (userToDelete) {
    userToDelete.followedBy = userToDelete.followedBy.filter(
      (elem) => elem.toString() !== req.user.id,
    );
    const updatedUserToDelete = queryCreator(userToDelete);

    User.findOneAndUpdate(
      { _id: req.params.userId },
      { $set: updatedUserToDelete },
      { new: true },
    ).catch((err) =>
      res.status(400).json({
        message: `Error happened on server: "${err}" `,
      }),
    );
  }

  User.findOne({ _id: req.user.id })
    .then((user) => {
      if (!user) {
        res.status(400).json({ message: `User not found` });
      } else {
        if (!user.followers.includes(req.params.userId)) {
          res.status(400).json({
            message: `User with _id "${req.params.userId}" is not present in your followers list.`,
          });

          return;
        }

        user.followers = user.followers.filter(
          (elem) => elem.toString() !== req.params.userId,
        );

        const updatedUser = queryCreator(user);

        User.findOneAndUpdate(
          { _id: req.user.id },
          { $set: updatedUser },
          { new: true },
        )
          .populate("awards")
          .populate("followedBy", "firstName lastName email avatarUrl")
          .populate("followers", "firstName lastName email avatarUrl")
          .then((user) => res.json(user))
          .catch((err) =>
            res.status(400).json({
              message: `Error happened on server: "${err}" `,
            }),
          );
      }
    })
    .catch((err) =>
      res.status(400).json({
        message: `Error happened on server: "${err}" `,
      }),
    );
};



// // оновлена функція з ден іт
// exports.getUsersFilterParams = async (req, res, next) => {
//   console.log("Incoming query params:", req.query); // Лог вхідних параметрів запиту
//
//   const mongooseQuery = filterParser(req.query);
//   console.log("Parsed mongoose query:", mongooseQuery); // Лог згенерованого запиту для MongoDB
exports.getUsersFilterParams = async (req, res, next) => {
    console.log("Incoming query params:", req.query);

    // 1. Отримуємо параметр 'search'
    const { search } = req.query;

    let finalQuery = {};

    // 2. Якщо search присутній, створюємо спеціальний запит
    if (search) {
        // Створюємо запит для пошуку за логіном, ігноруючи регістр
        const regex = new RegExp(search, 'i');
        finalQuery = {
            $or: [
                {login: regex},
                {firstName: regex},
                {lastName: regex},
            ]
        };
        console.log("Search query applied with $or:", finalQuery);
    } else {
        // 3. Якщо search відсутній, використовуємо filterParser для інших загальних фільтрів
        finalQuery = filterParser(req.query);
        console.log("Filter query applied:", finalQuery);
    }

const perPage = Number(req.query.perPage) || 10;
  const startPage = Number(req.query.startPage) || 1;
  const sort = req.query.sort || "date";

  try {
      const users = await User.find(finalQuery).select("-login -password -isAdmin")
          .skip(startPage * perPage - perPage)
          .limit(perPage)
          .sort(sort);

          console.log("Users found:", users);


      const usersQuantity = await User.countDocuments(finalQuery);

      console.log("Total users matching query:", usersQuantity);


      res.json({ users, usersQuantity });
  } catch (err) {
    console.error("Error in getUsersFilterParams:", err); // Лог помилки

      res.status(400).json({
          message: `Error happened on server: "${err}" `,
      });
  }
};






exports.addAwardToUser = async (req, res, next) => {
  let awardToAdd;

  try {
    awardToAdd = await Award.findOne({ _id: req.params.awardId });
  } catch (err) {
    res.status(400).json({
      message: `Error happened on server: "${err}" `,
    });
  }

  if (!awardToAdd) {
    res.status(404).json({
      message: `Award with id "${req.params.awardId}" is not found.`,
    });
  } else {
    User.findOne({ _id: req.user.id })
      .then((user) => {
        if (user.awards.includes(req.params.awardId)) {
          res.status(400).json({
            message: `Award with _id "${req.params.awardId}" already at users award list.`,
          });

          return;
        }
        user.awards = user.awards.concat(req.params.awardId);
        const updatedUser = queryCreator(user);

        User.findOneAndUpdate(
          { _id: req.user.id },
          { $set: updatedUser },
          { new: true },
        )
          .populate("awards")
          .populate("followedBy", "firstName lastName email avatarUrl")
          .populate("followers", "firstName lastName email avatarUrl")

          .then((user) => res.json(user))
          .catch((err) =>
            res.status(400).json({
              message: `Error happened on server: "${err}" `,
            }),
          );
      })
      .catch((err) =>
        res.status(400).json({
          message: `Error happened on server: "${err}" `,
        }),
      );
  }
};

exports.deleteAwardFromUser = async (req, res, next) => {
  User.findOne({ _id: req.user.id })
    .then((user) => {
      if (!user) {
        res.status(400).json({ message: `User not found` });
      } else {
        if (!user.awards.includes(req.params.awardId)) {
          res.status(400).json({
            message: `Award with _id "${req.params.awardId}" is absent at users award list.`,
          });

          return;
        }

        user.awards = user.awards.filter(
          (elem) => elem.toString() !== req.params.awardId,
        );

        const updatedUser = queryCreator(user);

        User.findOneAndUpdate(
          { _id: req.user.id },
          { $set: updatedUser },
          { new: true },
        )
          .populate("awards")
          .then((user) => res.json(user))
          .catch((err) =>
            res.status(400).json({
              message: `Error happened on server: "${err}" `,
            }),
          );
      }
    })
    .catch((err) =>
      res.status(400).json({
        message: `Error happened on server: "${err}" `,
      }),
    );
};
