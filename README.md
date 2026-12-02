# Virtual Memory & Address Translation Simulator

A simple C program that simulates virtual-to-physical address translation using paging, a page table, and FIFO page replacement.

## Specs Used in the Simulator
- **Page Size:** 256 bytes
- **Virtual Memory:** 8 pages (addresses `0` to `2047`)
- **Physical Memory:** 4 frames (addresses `0` to `1023`)
- **Initial State:** Pages `0` and `2` are pre-loaded into Frames `0` and `1`

## Compile and Run

```bash
gcc main.c -o simulator
./simulator
```

## How It Works
1. Enter a virtual address between `0` and `2047`.
2. The simulator calculates:
   - `Page Number = Virtual Address / 256`
   - `Page Offset = Virtual Address % 256`
3. It checks the page table to see if the page is in physical memory (`Valid == 1`):
   - **Page Hit:** Uses the mapped frame number directly.
   - **Page Fault:** Reports the fault and loads the page into the next available frame (using FIFO replacement when all 4 frames are full).
4. It calculates the final physical address:
   - `Physical Address = (Frame Number * 256) + Offset`
