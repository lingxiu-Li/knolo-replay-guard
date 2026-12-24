import {readFileSync} from 'node:fs';
import {replay} from './replay.mjs';
if(process.argv.length!==3){console.error('Usage: node cli.mjs <events.json>');process.exitCode=2}
else try{console.log(JSON.stringify(replay(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2))}catch(err){console.error(err.message);process.exitCode=1}
