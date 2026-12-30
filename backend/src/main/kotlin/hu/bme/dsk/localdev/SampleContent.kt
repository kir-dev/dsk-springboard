package hu.bme.dsk.localdev

/** Invented texts for local development. Production starts with an empty database. */
object SampleContent {

    data class Equipment(
        val sport: String,
        val name: String,
        val count: Int,
        val description: String,
        /** File name without extension in resources/image-samples. */
        val image: String? = null,
    )

    val equipments = listOf(
        Equipment("Labdarúgás", "Focilabda", 12, "5-ös méretű labda füvre és műfűre. Pumpát is adunk hozzá.", "football"),
        Equipment("Labdarúgás", "Focikapu", 2, "Összecsukható, 3 x 2 méteres kapu hálóval. Két ember kell a szállításához.", "goal"),
        Equipment("Labdarúgás", "Jelzőmez", 20, "Sárga és kék színben, felnőtt méretben."),
        Equipment("Asztalitenisz", "Pingpong asztal", 2, "Guruló, összecsukható beltéri asztal hálóval.", "table-tennis-table"),
        Equipment("Asztalitenisz", "Pingpong ütő", 10, "Kezdőknek és haladóknak is megfelelő ütő, két labdával.", "table-tennis-racket"),
        Equipment("Kosárlabda", "Kosárlabda", 8, "7-es méretű labda kültéri és beltéri pályára.", "basketball"),
        Equipment("Röplabda", "Röplabda", 6, "Puha borítású teremlabda.", "volleyball"),
        Equipment("Röplabda", "Röplabdaháló", 1, "Állítható magasságú háló tartóoszlopokkal."),
        Equipment("Tollaslabda", "Tollasütő", 10, "Könnyű alumínium ütő, három tollaslabdával.", "badminton-racket"),
        Equipment("Síelés", "Síléc", 6, "160 és 175 cm között, bottal együtt. A sícipőről neked kell gondoskodnod.", "ski"),
        Equipment("Túrázás", "Sátor", 5, "Háromszemélyes, kétrétegű sátor. Szárazon hozd vissza!", "tent"),
        Equipment("Túrázás", "Hálózsák", 8, "Három évszakos hálózsák, komfort hőmérséklete 5 fok."),
        Equipment("Falmászás", "Mászókötél", 4, "60 méteres dinamikus kötél. Csak gyakorlott mászóknak adjuk ki.", "climbing-rope"),
        Equipment("Falmászás", "Mászósisak", 6, "Állítható méretű sisak.", "climbing-helmet"),
        Equipment("Airsoft", "Airsoft fegyver", 8, "Elektromos airsoft replika akkumulátorral. Védőszemüveggel együtt kérd!", "airsoft"),
        Equipment("Airsoft", "Védőszemüveg", 10, "Páramentes védőszemüveg."),
        Equipment("Ökölvívás", "Bokszkesztyű", 8, "10 és 14 unciás kesztyűk. A boxteremben is használhatod.", "boxing-gloves"),
    )

    /** Title and content, oldest first. */
    val articles = listOf(
        "Elindult az új weboldalunk" to
            "Mostantól itt olvashatod a kör híreit, itt bérelhetsz sportszert, és itt foglalhatod le a boxtermet is.\n\n" +
            "Belépni AuthSCH- vagy Google-fiókkal tudsz.",
        "Új sátrak a raktárban" to
            "Öt új, háromszemélyes sátorral bővült a készletünk. A tavaszi túrákra érdemes időben lefoglalni őket.",
        "Kollégiumi pingpongbajnokság" to
            "Jövő hónapban újra megrendezzük a pingpongbajnokságot. Egyéniben és párosban is lehet nevezni.\n\n" +
            "Ütőt a helyszínen adunk, de a sajátodat is hozhatod.\n\n" +
            "A csoportmeccsek két nyert szettig tartanak, a döntő háromig. A beosztást a verseny előtti napon tesszük közzé.\n\n" +
            "Szurkolókat is várunk, a győztesek emléklapot kapnak!",
        "Kitakarítottuk a boxtermet" to
            "Új bokszzsákot szereltünk fel, és kicseréltük a szőnyeget. Edzés után kérjük, töröld le az eszközöket!",
        "Keressük az új körtagokat" to
            "Szeretsz sportolni, és szívesen segítenél a raktár vagy az események szervezésében? Gyere el a következő " +
            "körgyűlésre!",
    )

    val faqs = listOf(
        "Ki bérelhet sportszert?" to "Bárki, aki belép az oldalra AuthSCH- vagy Google-fiókkal.",
        "Mennyivel előre kell leadni a bérlést?" to "Legkésőbb a kezdés előtti napon. Aznapra már nem fogadunk kérést.",
        "Mi történik, miután elküldtem a kérést?" to
            "A sporteszköz felelős elfogadja vagy elutasítja. Az állapotát a profilodon tudod követni.",
        "Vissza tudom vonni a bérlést?" to "Igen, a sportszerek átvételéig a profilodon bármikor.",
        "Hogyan foglalhatom le a boxtermet?" to
            "Válassz egy szabad időpontot a Boxterem oldalon. A foglalás azonnal érvényes, nem kell megvárnod a jóváhagyást.",
        "Mennyi időre foglalható a boxterem?" to
            "Egyszerre legfeljebb 4 órára, 8 és 24 óra között, legkorábban másnapra és legfeljebb két hétre előre.",
        "Mi a teendő, ha megsérült egy sportszer?" to "Szólj visszahozáskor a raktárosnak, közösen megoldjuk.",
    )
}
