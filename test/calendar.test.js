import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calendar} from '../lib/contributions.js'
import {githubPage} from '../lib/github.js'
test('GitHub days match by id, sort across year boundaries and reset streaks',()=>{
 const rows=['2027-01-01','2026-12-31','2026-12-30','2027-01-02'].map((d,i)=>`<td data-date="${d}" id="contribution-day-component-${i}" data-level="${i}"><tool-tip for="contribution-day-component-${i}">${i||'No'} contributions on date</tool-tip>`)
 const c=calendar(rows.join(''))
 assert.deepEqual([c.total,c.current,c.best,c.active],[6,1,2,3])
 assert.throws(()=>calendar(rows.slice(1).join('')))
 for(const [,code] of githubPage().matchAll(/<script>(.*?)<\/script>/gs))new Function(code)
})
test('An empty final GitHub day preserves yesterday, but a missed day breaks the streak',()=>{
 const days=[2,1,0,0].map((n,i)=>`<td data-date="2027-01-0${i+1}" id="contribution-day-component-${i}" data-level="${n}"><tool-tip for="contribution-day-component-${i}">${n||'No'} contributions on date</tool-tip>`)
 assert.equal(calendar(days.slice(0,3).join('')).current,2)
 assert.equal(calendar(days.join('')).current,0)
})
