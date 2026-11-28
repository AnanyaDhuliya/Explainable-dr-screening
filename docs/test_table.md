| # | Test | Expected | Actual | Pass/Fail |
|---|------|----------|--------|-----------|
| 1 | Upload valid retinal image | Goes to Results with heatmap | | |
| 2 | Upload .pdf or .txt | "Only JPG and PNG" error | | |
| 3 | Upload image over 5 MB | "File too large" error | | |
| 4 | Upload selfie | "Does not look like retinal photograph" | | |
| 5 | Upload blurred retina | Blur error | | |
| 6 | Upload very dark retina | Too dark error | | |
| 7 | Stop backend, click Analyze | "Could not reach the server" | | |
| 8 | Switch to Hindi on an error | Message changes to Hindi | | |
| 9 | Move Screening, Results, Screening | Image and result still there | | |
| 10 | Open History, click View | Summary opens, no image | | |
| 11 | Refresh Results page | "No result to show yet" | | |
| 12 | Narrow browser window | Hamburger menu works | | |