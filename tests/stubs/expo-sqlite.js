const { DatabaseSync } = require('node:sqlite');

/** A real SQLite database in the memory of the PC, with the functions that the app uses. */
class Database {
  #database = new DatabaseSync(':memory:');

  execSync(sql) {
    this.#database.exec(sql);
  }
  getAllSync(sql, ...values) {
    return this.#database.prepare(sql).all(...values);
  }
  runSync(sql, ...values) {
    this.#database.prepare(sql).run(...values);
  }
  withTransactionSync(work) {
    this.#database.exec('BEGIN');
    try {
      work();
      this.#database.exec('COMMIT');
    } catch (error) {
      try {
        this.#database.exec('ROLLBACK');
      } catch {
        // As in the real package: the first error is the one that counts.
      }
      throw error;
    }
  }
}

module.exports = { openDatabaseSync: () => new Database() };
