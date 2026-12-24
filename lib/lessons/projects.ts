import type { Lesson } from '../lessons';
import { calculator } from '../projects/calculator';
import { studentRecords } from '../projects/student-records';
import { contacts } from '../projects/contacts';
import { library } from '../projects/library';
import { recordFile } from '../projects/record-file';
import { textStats } from '../projects/text-stats';
import { configParser } from '../projects/config-parser';
import { ifaceValidator } from '../projects/iface-validator';
import { subnetCalc } from '../projects/subnet-calc';
import { vlanManager } from '../projects/vlan-manager';
import { recordParser } from '../projects/record-parser';
import { routingTable } from '../projects/routing-table';

export const lesson: Lesson = {
  id: 'projects',
  group: 'Practice',
  title: 'Guided projects',
  icon: 'Hammer',
  color: '#364fc7',
  tagline: 'Twelve complete programs built step by step: records, files, text processing, configuration parsing, network addressing, a robust record parser and a routing table on a prefix trie.',
  minutes: 300,
  keyPoints: [
    'Split a program into small functions: input, validation, processing and output.',
    'Validate every input and report errors with enough context (line number, value) to fix them.',
    'Separate the data (structures, arrays) from the operations on it.',
    'Test with normal input, edge cases and invalid input; the expected outputs here come from running the reference solutions.',
  ],
  blocks: [
    { t: 'p', text: 'Each project is a complete program that combines several lessons. Every project page has the same parts: the problem, the requirements, the concepts it needs (with links to where they are explained), sample input and output, a step-by-step plan, an editable program with test cases checked by gcc, the error cases it must handle, ideas for extending it, and the complete solution, which you can run and change.' },
    { t: 'note', tone: 'info', title: 'Real output only', text: 'The expected output of every test was produced by compiling and running the reference solution with gcc (`-std=c17 -Wall -Wextra`). Projects that store data in files use a file in the program\'s working directory; an online runner that does not allow creating files makes `fopen` fail, and the program reports that.' },
    ...calculator,
    ...studentRecords,
    ...contacts,
    ...library,
    ...recordFile,
    ...textStats,
    ...configParser,
    ...ifaceValidator,
    ...subnetCalc,
    ...vlanManager,
    ...recordParser,
    ...routingTable,
  ],
};
