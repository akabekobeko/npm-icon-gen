import icongen from "icon-gen";

const options = {
  ico: {
    name: "foo",
  },
  icns: {
    name: "bar",
  },
  favicon: {
    name: "icon-",
  },
  report: true,
};

icongen("./data/sample.svg", "./icons", options)
  .then((_results) => {
    console.log("Completed!!");
  })
  .catch((err) => {
    console.error(err);
    // Notify the failure to the caller (e.g. CI)
    process.exitCode = 1;
  });
