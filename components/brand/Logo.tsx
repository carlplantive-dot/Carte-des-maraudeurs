/**
 * Logo « Cœur de Paris ».
 *
 * La maison, le cœur et les mains sont vectorisés à partir du logo
 * « Noël des sans-abris » (mêmes formes, mêmes couleurs) ; le titre en arc
 * reprend la composition d'origine avec le nom « Cœur de Paris ».
 */

const TOIT_ET_MAINS =
  "M 985 609 C 974 610 972 610 957 624 C 943 636 919 655 888 679 C 874 689 856 704 846 711 C 800 748 775 767 747 788 C 740 793 730 802 694 830 C 684 838 671 848 666 853 C 660 857 644 869 631 880 C 617 890 597 906 586 915 C 574 923 556 937 546 945 C 524 963 494 985 468 1006 C 413 1047 412 1049 412 1060 C 412 1068 414 1071 430 1086 C 457 1113 475 1117 503 1104 C 515 1098 565 1062 605 1031 C 608 1029 617 1022 625 1016 C 649 997 661 988 665 984 C 668 982 672 979 675 977 C 678 974 685 969 690 964 C 696 960 707 952 714 946 C 738 928 772 901 808 873 C 827 857 849 839 858 833 C 866 826 876 818 881 815 C 885 811 894 804 900 799 C 907 793 916 786 920 783 C 924 779 929 775 932 773 C 944 762 954 755 968 742 C 993 721 997 718 1000 718 C 1002 718 1007 722 1020 732 C 1065 770 1101 800 1131 824 C 1145 835 1163 850 1171 857 C 1179 863 1190 872 1195 876 C 1215 892 1237 909 1247 916 C 1257 924 1262 928 1299 957 C 1307 963 1321 974 1330 981 C 1339 988 1351 998 1357 1002 C 1363 1007 1373 1014 1379 1019 C 1385 1024 1400 1035 1412 1045 C 1505 1115 1523 1121 1565 1087 C 1597 1062 1597 1052 1563 1027 C 1558 1023 1547 1015 1540 1008 C 1532 1002 1517 991 1506 982 C 1495 974 1483 966 1481 964 C 1478 961 1471 956 1465 952 C 1422 919 1410 909 1408 906 C 1407 902 1407 886 1408 847 C 1413 747 1414 705 1413 701 C 1410 694 1411 694 1347 694 C 1277 694 1270 694 1265 699 C 1257 706 1257 706 1256 749 C 1256 798 1257 796 1241 782 C 1235 777 1219 763 1205 751 C 1190 740 1173 726 1167 721 C 1160 716 1146 704 1135 695 C 1116 680 1096 663 1067 640 C 1058 633 1047 624 1042 620 C 1029 608 1029 609 1010 608 C 1001 608 989 609 985 609 M 512 1135 C 498 1138 491 1150 482 1188 C 465 1257 470 1342 495 1428 C 515 1497 569 1562 655 1617 C 691 1641 688 1640 748 1657 C 772 1664 808 1676 864 1696 C 915 1714 913 1713 934 1724 C 954 1734 960 1736 969 1734 C 987 1730 996 1713 990 1692 C 988 1688 987 1681 987 1677 C 983 1636 983 1631 976 1611 C 972 1597 970 1592 959 1568 C 956 1562 953 1553 952 1548 C 951 1544 949 1538 948 1536 C 941 1519 894 1481 850 1455 C 786 1418 744 1387 695 1340 C 667 1313 655 1305 633 1304 C 618 1303 612 1306 603 1318 C 599 1323 598 1321 588 1301 C 571 1268 571 1267 570 1234 C 568 1187 566 1173 558 1158 C 550 1142 529 1131 512 1135 M 1471 1136 C 1442 1144 1432 1167 1431 1235 C 1430 1269 1430 1270 1428 1277 C 1422 1292 1408 1321 1404 1327 C 1401 1330 1399 1328 1396 1322 C 1390 1309 1381 1305 1364 1305 C 1343 1306 1336 1310 1308 1338 C 1286 1359 1274 1370 1260 1382 C 1234 1403 1194 1431 1153 1455 C 1102 1486 1060 1519 1053 1536 C 1052 1538 1050 1544 1049 1549 C 1048 1556 1045 1563 1040 1573 C 1023 1609 1019 1626 1016 1666 C 1015 1675 1014 1684 1013 1689 C 1005 1718 1020 1739 1045 1734 C 1053 1733 1058 1731 1076 1721 C 1101 1707 1221 1665 1274 1651 C 1301 1644 1312 1640 1329 1629 C 1396 1587 1429 1558 1465 1509 C 1500 1461 1511 1429 1525 1336 C 1534 1271 1526 1189 1506 1150 C 1499 1135 1489 1131 1471 1136";

const REFLETS =
  "M 575 1279 C 574 1282 578 1301 582 1319 C 586 1331 589 1343 591 1346 C 591 1347 592 1349 592 1350 C 592 1350 593 1351 593 1352 C 594 1353 595 1355 595 1357 C 596 1360 597 1363 598 1366 C 600 1368 602 1374 605 1379 C 607 1384 610 1390 611 1393 C 615 1399 629 1421 632 1425 C 634 1426 636 1429 637 1431 C 643 1439 662 1460 676 1472 C 684 1479 703 1492 715 1499 C 720 1502 726 1506 728 1507 C 731 1509 734 1510 734 1508 C 734 1506 724 1494 720 1491 C 718 1489 716 1487 716 1485 C 715 1484 699 1467 680 1448 C 661 1429 643 1411 640 1407 C 637 1403 634 1399 632 1397 C 629 1394 620 1380 620 1380 C 620 1379 618 1376 616 1373 C 607 1358 602 1345 601 1333 C 601 1325 600 1323 598 1320 C 594 1314 586 1299 582 1288 C 577 1278 576 1277 575 1279 M 1422 1292 C 1413 1312 1403 1329 1400 1331 C 1399 1332 1398 1334 1398 1339 C 1397 1347 1395 1356 1392 1360 C 1392 1362 1391 1364 1391 1365 C 1391 1366 1391 1367 1390 1368 C 1389 1368 1388 1369 1388 1370 C 1382 1384 1362 1407 1326 1444 C 1310 1460 1292 1480 1276 1498 C 1266 1509 1269 1511 1282 1503 C 1287 1500 1292 1497 1294 1495 C 1297 1494 1304 1489 1312 1483 C 1314 1482 1317 1480 1318 1479 C 1319 1477 1321 1476 1321 1476 C 1325 1476 1365 1436 1365 1432 C 1365 1432 1366 1430 1367 1429 C 1369 1428 1370 1426 1372 1425 C 1373 1423 1375 1419 1378 1416 C 1380 1413 1382 1410 1382 1410 C 1382 1409 1383 1408 1383 1407 C 1389 1401 1409 1361 1414 1344 C 1419 1331 1424 1312 1425 1305 C 1425 1302 1426 1297 1427 1294 C 1427 1291 1428 1287 1428 1284 C 1428 1279 1428 1279 1422 1292";

const COEUR =
  "M 824 940 C 685 964 639 1111 729 1241 C 761 1288 817 1347 889 1410 C 894 1414 917 1435 941 1456 C 984 1493 996 1503 1001 1506 C 1004 1508 1007 1506 1020 1494 C 1026 1489 1042 1475 1056 1463 C 1170 1362 1212 1321 1256 1267 C 1271 1248 1294 1211 1304 1190 C 1324 1143 1327 1089 1312 1045 C 1309 1035 1301 1018 1296 1012 C 1294 1009 1291 1004 1288 1000 C 1259 956 1191 930 1135 942 C 1086 952 1041 981 1011 1022 C 1001 1035 1001 1035 993 1024 C 965 981 923 953 873 942 C 864 940 831 938 824 940";

export const COULEURS_LOGO = {
  or: "#EEBA4A",
  reflet: "#FEE74B",
  coeur: "#C9242C",
  encre: "#39302E",
} as const;

/** Les formes du logo, dans le repère d'origine (2000 × 2000). */
function Formes({ battement, monochrome }: { battement?: boolean; monochrome?: string }) {
  return (
    <>
      <path d={TOIT_ET_MAINS} fill={monochrome ?? COULEURS_LOGO.or} />
      {!monochrome && <path d={REFLETS} fill={COULEURS_LOGO.reflet} />}
      <path
        d={COEUR}
        fill={monochrome ? "currentColor" : COULEURS_LOGO.coeur}
        className={battement ? "coeur-battant" : undefined}
      />
    </>
  );
}

interface MarqueProps {
  className?: string;
  /** Le cœur bat doucement (désactivé si l'utilisateur réduit les animations). */
  battement?: boolean;
  /** Dessine toit et mains dans une seule couleur (ex. sur fond sombre). */
  monochrome?: string;
  titre?: string;
}

/** La maison, le cœur et les mains — sans le titre. */
export function LogoMarque({ className, battement, monochrome, titre }: MarqueProps) {
  return (
    <svg
      viewBox="396 592 1218 1160"
      className={className}
      role={titre ? "img" : undefined}
      aria-hidden={titre ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      {titre && <title>{titre}</title>}
      <Formes battement={battement} monochrome={monochrome} />
    </svg>
  );
}

interface CompletProps {
  className?: string;
  battement?: boolean;
  /** Texte posé en arc au-dessus de la maison. */
  nom?: string;
  /** Identifiant unique du tracé de l'arc (à changer si plusieurs logos sur la page). */
  idArc?: string;
  couleurTexte?: string;
}

/** Le logo complet : titre en arc au-dessus de la maison, comme l'original. */
export function LogoComplet({
  className,
  battement,
  nom = "Cœur de Paris",
  idArc = "arc-logo",
  couleurTexte = COULEURS_LOGO.encre,
}: CompletProps) {
  // Arc centré sur la maison, rayon de la ligne de base : 715.
  const tailleTexte = nom.length > 15 ? 165 : 200;
  return (
    <svg
      viewBox="270 230 1460 1530"
      className={className}
      role="img"
      aria-label={nom}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <path id={idArc} d="M 296 1006 A 715 715 0 0 1 1704 1006" fill="none" />
      </defs>
      <text
        fill={couleurTexte}
        fontSize={tailleTexte}
        fontWeight={600}
        letterSpacing={nom.length > 15 ? 2 : 6}
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <textPath href={`#${idArc}`} startOffset="50%" textAnchor="middle">
          {nom}
        </textPath>
      </text>
      <Formes battement={battement} />
    </svg>
  );
}

/** Marque + nom en ligne, pour l'en-tête. */
export function LogoEnLigne({ className, sousTitre = true }: { className?: string; sousTitre?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <LogoMarque className="h-9 w-auto flex-shrink-0 sm:h-10" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.32rem] font-semibold tracking-tight text-encre sm:text-[1.45rem]">
          Cœur de Paris
        </span>
        {sousTitre && (
          <span className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-encre-douce">
            Solidarité · Châtelet & alentours
          </span>
        )}
      </span>
    </span>
  );
}
