/**
 * Builds a stand-in for a package whose native half does not exist in Jest. Every function that the app imports from it
 * is an empty mock, apart from the exports given here. Tests that need an answer set one, or mock the code above it.
 */
module.exports = (known = {}) =>
  new Proxy(
    { __esModule: true, ...known },
    {
      get(exported, name) {
        if (typeof name === 'string' && !(name in exported)) exported[name] = jest.fn();
        return exported[name];
      },
    },
  );
