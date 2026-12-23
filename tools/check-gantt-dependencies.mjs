import assert from 'node:assert/strict';
import {dependencyPath} from '../gantt-dependencies.mjs';
assert.equal(dependencyPath({x:100,y:60},{x:180,y:96}),'M 100 60 H 118 V 96 H 180');
assert.equal(dependencyPath({x:100,y:96},{x:100,y:60}),'M 100 96 H 112 V 78 H 88 V 60 H 100');
assert.equal(dependencyPath({x:140,y:60},{x:80,y:132}),'M 140 60 H 152 V 78 H 68 V 132 H 80');
assert.equal(dependencyPath(null,{x:80,y:60}),null);
assert.equal(dependencyPath({x:NaN,y:60},{x:80,y:96}),null);
console.log('PASS: conectores ortogonales, precedencia en ambas direcciones de filas, entrada por el inicio y extremos ausentes.');
