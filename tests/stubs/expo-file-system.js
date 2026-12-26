/** What the app has written, by address. */
const files = new Map();

const join = (parts) => parts.map((part) => part.uri ?? part).join('/');

class File {
  constructor(...parts) {
    this.uri = join(parts);
  }
  get size() {
    return files.get(this.uri)?.length ?? 0;
  }
  async write(text) {
    files.set(this.uri, text);
  }
  async text() {
    return files.get(this.uri);
  }
  static pickFileAsync = jest.fn();
}

class Directory {
  constructor(...parts) {
    this.uri = join(parts);
  }
  get exists() {
    return files.has(this.uri);
  }
  create() {
    files.set(this.uri, '');
  }
  delete() {
    for (const uri of files.keys()) if (uri.startsWith(this.uri)) files.delete(uri);
  }
}

module.exports = { files, File, Directory, Paths: { cache: { uri: 'file:///cache' } } };
