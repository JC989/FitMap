# FitMap Operations

Open [FitMap Operations.twbx](FitMap%20Operations.twbx) in Tableau Desktop Public Edition. The package includes all three CSV exports and their Tableau extracts.

| View | What it shows |
| --- | --- |
| Popular gyms | One marker per gym at its supplied longitude and latitude. Marker size shows popularity, which combines reviews and trainer sessions. Color shows the gym’s average rating. |
| Maintenance requests | Distinct requests by status. Hover over any status to see the overall unresolved count. |
| Average days open | Mean days open at each gym for unresolved requests as of the export. |
| Average rating | Mean review rating by gym. The overall rating uses each individual review, so gyms with more reviews contribute proportionally. |

The supplied snapshot has 9 gyms, 7 repair requests, and 19 reviews. St. Nicholas Park Fitness Area leads with a popularity score of 7. Three open and two scheduled requests make five unresolved repairs. The overall average is 4.11.

## Refresh and publish

1. Export the three views defined in [fitmap_tableau_views.sql](../fitmap_tableau_views.sql) and replace the matching CSVs in [Data](Data).
2. Unpack a copy of the workbook and replace its three CSVs with the new exports. Open the unpacked `.twb` and refresh the extract for each data source. Save the refreshed workbook as a Tableau Packaged Workbook (`.twbx`).
3. Open the dashboard, then choose **Server → Tableau Public → Save to Tableau Public** and sign in. Use **Share** on the published dashboard to copy its link.
