import { randomBytes } from 'node:crypto';
import { hashOwner, openStore } from './store.mjs';

const args = process.argv.slice(2);
const filename = process.env.ACCESS_DB;
if (!filename || args.length !== 1 || !['--stdin', '--generate'].includes(args[0])) {
  console.error('Set ACCESS_DB to a private SQLite path and use --generate or --stdin.');
  process.exit(1);
}

let secret;
if (args[0] === '--generate') {
  secret = randomBytes(24).toString('base64url');
} else {
  process.stdin.setEncoding('utf8');
  let input = '';
  for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > 258) break;
  }
  secret = input.replace(/\r?\n$/, '');
}
if (secret.length < 20 || secret.length > 256) {
  console.error('Use an owner passphrase between 20 and 256 characters.');
  process.exit(1);
}

const store = openStore(filename);
try {
  store.setOwner(await hashOwner(secret));
  if (args[0] === '--generate') process.stdout.write(secret + '\n');
  console.error('Owner login saved. Previous owner sessions are signed out.');
} finally {
  store.close();
}
