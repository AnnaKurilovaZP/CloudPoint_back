const excludedParams = ["sort", "perPage", "startPage"]; // Параметри, які не використовуються для фільтрації

module.exports = function filterParser(filtersQueryString) {
  const mongooseQuery = {};

  return Object.keys(filtersQueryString).reduce(
    (mongooseQuery, filterParam) => {
      const value = filtersQueryString[filterParam];

      if (excludedParams.includes(filterParam)) {
        // Пропускаємо параметри, які не стосуються фільтрації
        return mongooseQuery;
      }

      if (value.includes(",")) {
        // Якщо значення - це список, розділений комами, використовуємо $in
        mongooseQuery[filterParam] = {
          $in: value.split(",").map((item) => decodeURI(item)),
        };
      } else if (value.match(/^\/.+\/[a-z]*$/i)) {
        // Якщо значення виглядає як регулярний вираз (наприклад, /misha/i)
        const regexParts = value.match(/^\/(.+)\/([a-z]*)$/i); // Розбиваємо на шаблон і прапори
        mongooseQuery[filterParam] = {
          $regex: new RegExp(regexParts[1], regexParts[2]), // Створюємо RegExp
        };
      } else {
        // В іншому випадку просто додаємо значення
        mongooseQuery[filterParam] = decodeURI(value);
      }

      return mongooseQuery;
    },
    mongooseQuery
  );
};
