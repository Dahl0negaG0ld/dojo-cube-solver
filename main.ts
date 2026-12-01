import { mkdirSync,readdirSync,readFileSync,writeFileSync } from 'node:fs';
import {join} from 'node:path';
import {Cube,moveName,rotate,inverse} from './cube.mjs';
import {initTables,solve} from './twophase.mjs';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const maps=[[0,1,2,3,4,5],[1,2,0,4,5,3],[2,0,1,5,3,4]];
initTables();
const entries=readdirSync(I).sort().map(id=>({id,cube:Cube.fromFacelets(readFileSync(join(I,id,'cube.txt'),'utf8').trim()),best:null}));
function save(e){const {id,best}=e; mkdirSync(join(O,id),{recursive:true});writeFileSync(join(O,id,'solution.txt'),best.map(moveName).join(' ')+'\n'); }
function direct(e,budget){const {cube}=e;let best=e.best; for(const inv of [false,true])for(const map of maps){if(best && best.length<=16)continue;const c=rotate(inv?inverse(cube):cube,map);const {moves}=solve(c,{maxLength:best?best.length-1:22,nodes:budget});if(moves){let m=moves.map(x=>map.indexOf(Math.floor(x/3))*3+x%3);if(inv)m=m.reverse().map(x=>Math.floor(x/3)*3+2-x%3);if(cube.clone().apply(m).isSolved())best=m;}}
e.best=best;}
function premoves(e){const {cube}=e;let best=e.best; for(const pre of [0,2,3,5,6,8,9,11,12,14,15,17,1,4,7,10,13,16])for(const inv of [false,true])for(const map of maps){if(best && best.length<=16)continue;const base=inv?inverse(cube):cube;const c=rotate(new Cube().turn(pre).cornerMultiply(base).edgeMultiply(base),map);const {moves}=solve(c,{maxLength:best?best.length-2:22,nodes:260000});if(moves){let m=moves.map(x=>map.indexOf(Math.floor(x/3))*3+x%3);m.push(pre);if(inv)m=m.reverse().map(x=>Math.floor(x/3)*3+2-x%3);if((!best||m.length<best.length)&&cube.clone().apply(m).isSolved())best=m;}}
e.best=best;}
for(const e of entries){direct(e,1000000);if(!e.best)e.best=solve(e.cube,{maxLength:30,first:true,nodes:5000000}).moves;if(!e.best||!e.cube.clone().apply(e.best).isSolved())throw Error('Invalid solution');save(e);}
for(const e of [...entries].sort((a,b)=>b.best.length-a.best.length)){direct(e,14000000);save(e);}
for(const e of [...entries].sort((a,b)=>b.best.length-a.best.length)){premoves(e);save(e);}
for(const e of entries)console.log(e.id,e.best.length);
