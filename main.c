#include <stdio.h>

#define PAGE_SIZE 256
#define NUM_PAGES 8
#define NUM_FRAMES 4
#define MAX_VIRTUAL_ADDR (NUM_PAGES * PAGE_SIZE - 1)

int page_table[NUM_PAGES];
int valid[NUM_PAGES];
int frame_table[NUM_FRAMES];

int next_frame = 0;
int hits = 0;
int page_faults = 0;

void init_memory() {
  for (int i = 0; i < NUM_PAGES; i++) {
    page_table[i] = -1;
    valid[i] = 0;
  }

  for (int i = 0; i < NUM_FRAMES; i++) {
    frame_table[i] = -1;
  }

  // Pre-load a couple of pages so the user can test both hits and faults right
  // away
  page_table[0] = 0;
  valid[0] = 1;
  frame_table[0] = 0;

  page_table[2] = 1;
  valid[2] = 1;
  frame_table[1] = 2;

  next_frame = 2;
  hits = 0;
  page_faults = 0;
}

void print_page_table() {
  printf("\n--- PAGE TABLE ---\n");
  printf("Page #\tValid\tFrame #\tStatus\n");
  printf("--------------------------------------\n");
  for (int i = 0; i < NUM_PAGES; i++) {
    if (valid[i] == 1) {
      printf("  %d\t  %d\t  %d\tIn Memory\n", i, valid[i], page_table[i]);
    } else {
      printf("  %d\t  %d\t  -\tNot in Memory\n", i, valid[i]);
    }
  }
  printf("--------------------------------------\n");
}

void translate_address(int virtual_addr) {
  if (virtual_addr < 0 || virtual_addr > MAX_VIRTUAL_ADDR) {
    printf("\nError: Virtual address must be between 0 and %d.\n",
           MAX_VIRTUAL_ADDR);
    return;
  }

  printf("\n=== Translating Virtual Address: %d ===\n", virtual_addr);

  // Step 1: Split virtual address into page number and offset
  int page_num = virtual_addr / PAGE_SIZE;
  int offset = virtual_addr % PAGE_SIZE;

  printf("Step 1: Break down the Virtual Address\n");
  printf("  Page Number = %d / %d = %d\n", virtual_addr, PAGE_SIZE, page_num);
  printf("  Page Offset = %d %% %d = %d\n", virtual_addr, PAGE_SIZE, offset);

  // Step 2: Check the page table
  printf("\nStep 2: Look up Page %d in the Page Table\n", page_num);
  int frame_num;

  if (valid[page_num] == 1) {
    frame_num = page_table[page_num];
    hits++;
    printf("  Page Hit! Page %d is already in Frame %d.\n", page_num,
           frame_num);
  } else {
    page_faults++;
    printf("  PAGE FAULT! Page %d is not in physical memory.\n", page_num);

    // Allocate the next frame using simple FIFO replacement
    frame_num = next_frame;

    if (frame_table[frame_num] != -1) {
      int old_page = frame_table[frame_num];
      printf("  Memory full -> Replacing Page %d in Frame %d.\n", old_page,
             frame_num);
      valid[old_page] = 0;
      page_table[old_page] = -1;
    }

    page_table[page_num] = frame_num;
    valid[page_num] = 1;
    frame_table[frame_num] = page_num;
    next_frame = (next_frame + 1) % NUM_FRAMES;

    printf("  Loaded Page %d into Frame %d.\n", page_num, frame_num);
  }

  // Step 3: Compute the physical address
  int physical_addr = (frame_num * PAGE_SIZE) + offset;

  printf("\nStep 3: Calculate Physical Address\n");
  printf("  Physical Address = (Frame %d * %d) + %d = %d\n", frame_num,
         PAGE_SIZE, offset, physical_addr);
}

void print_stats() {
  int total = hits + page_faults;
  printf("\n--- MEMORY STATS ---\n");
  printf("Total Translations : %d\n", total);
  printf("Page Hits          : %d\n", hits);
  printf("Page Faults        : %d\n", page_faults);
  printf("--------------------\n");
}

void clear_input() {
  int c;
  while ((c = getchar()) != '\n' && c != EOF) {
  }
}

int main() {
  int choice;
  int virtual_addr;

  init_memory();

  printf("==============================================\n");
  printf("  Virtual Memory & Address Translation Simulator\n");
  printf("==============================================\n");
  printf("Page Size       : %d bytes\n", PAGE_SIZE);
  printf("Virtual Pages   : %d (Addresses 0 to %d)\n", NUM_PAGES,
         MAX_VIRTUAL_ADDR);
  printf("Physical Frames : %d (Addresses 0 to %d)\n", NUM_FRAMES,
         NUM_FRAMES * PAGE_SIZE - 1);

  while (1) {
    printf("\nMenu:\n");
    printf("1. Translate a Virtual Address\n");
    printf("2. Display Page Table\n");
    printf("3. View Hits & Page Faults\n");
    printf("4. Reset Memory\n");
    printf("5. Exit\n");
    printf("Enter your choice: ");

    if (scanf("%d", &choice) != 1) {
      printf("Invalid input. Please enter a number.\n");
      clear_input();
      continue;
    }

    if (choice == 1) {
      printf("Enter Virtual Address (0 - %d): ", MAX_VIRTUAL_ADDR);
      if (scanf("%d", &virtual_addr) != 1) {
        printf("Invalid address. Please enter an integer.\n");
        clear_input();
        continue;
      }
      translate_address(virtual_addr);
    } else if (choice == 2) {
      print_page_table();
    } else if (choice == 3) {
      print_stats();
    } else if (choice == 4) {
      init_memory();
      printf("\nMemory has been reset.\n");
    } else if (choice == 5) {
      printf("\nExiting simulator. Goodbye!\n");
      break;
    } else {
      printf("\nPlease choose a valid option (1-5).\n");
    }
  }

  return 0;
}
