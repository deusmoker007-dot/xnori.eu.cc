import { readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const projects = runInNewContext(readFileSync('../projects.js', 'utf8') + '\nprojects');
const token = randomBytes(32).toString('hex');
const hash = createHash('sha256').update(token).digest('hex');
const sql = projects.reverse().map(p => `INSERT INTO projects(slug,version,data) VALUES('${p.slug}','${randomUUID()}','${JSON.stringify(p).replaceAll("'", "''")}');`);
sql.push(`INSERT INTO owner(id,invite) VALUES(1,'${hash}');`);
writeFileSync(process.argv[2], sql.join('\n'), {flag:'wx'});
writeFileSync(process.argv[3], `${process.argv[4]}/43b1829e8387443a9f/#setup=${token}`, {flag:'wx',mode:0o600});
