document.addEventListener('DOMContentLoaded', () => {
    // --- Global Elements and Initial Setup ---
    const currentDateElement = document.getElementById('current-date');
    const currentTimeElement = document.getElementById('current-time');
    const responsibleNameInput = document.getElementById('responsible-name');
    const sidebarLinks = document.querySelectorAll('.sidebar nav ul li a');
    const pageSections = document.querySelectorAll('.page-section');

    // Load responsible name from localStorage
    responsibleNameInput.value = localStorage.getItem('responsibleName') || '';
    responsibleNameInput.addEventListener('input', (e) => {
        localStorage.setItem('responsibleName', e.target.value);
    });

    // Update date and time
    function updateDateTime() {
        const now = new Date();
        currentDateElement.textContent = now.toLocaleDateString('fr-FR');
        currentTimeElement.textContent = now.toLocaleTimeString('fr-FR');
    }
    setInterval(updateDateTime, 1000);
    updateDateTime();

    // Navigation and Page Switching
    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);

            // Remove active class from all sections and links
            pageSections.forEach(section => section.classList.remove('active'));
            sidebarLinks.forEach(item => item.classList.remove('active'));

            // Add active class to the clicked section and link
            document.getElementById(targetId).classList.add('active');
            link.classList.add('active');

            // Special handling for dashboard charts when it becomes active
            if (targetId === 'dashboard') {
                updateDashboardCharts();
            } else if (targetId === 'bilan') {
                // Ensure bilan section updates when navigated to
                // Trigger the click event on the showBilanBtn to update the table
                document.getElementById('show-bilan-btn').click();
            }
        });
    });

    // Set initial active section (Dashboard)
    document.getElementById('dashboard').classList.add('active');
    document.querySelector('.sidebar nav ul li a[href="#dashboard"]').classList.add('active');

    // --- Data Storage (using localStorage) ---
    let alimentsData = JSON.parse(localStorage.getItem('alimentsData')) || [];
    let formulesData = JSON.parse(localStorage.getItem('formulesData')) || [];
    let matiereRecueData = JSON.parse(localStorage.getItem('matiereRecueData')) || [];
    let productionData = JSON.parse(localStorage.getItem('productionData')) || [];

    function saveToLocalStorage(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    // --- Helper Functions ---
    function generateReportNumber(prefix) {
        const now = new Date();
        const year = now.getFullYear().toString().slice(-2);
        const month = (now.getMonth() + 1).toString().padStart(2, '0');
        const day = now.getDate().toString().padStart(2, '0');
        const hours = now.getHours().toString().padStart(2, '0');
        const minutes = now.getMinutes().toString().padStart(2, '0');
        const seconds = now.getSeconds().toString().padStart(2, '0');
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `${prefix}-${year}${month}${day}-${hours}${minutes}${seconds}-${random}`;
    }

    function getFormattedDate(dateObj) {
        const year = dateObj.getFullYear();
        const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
        const day = dateObj.getDate().toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function getMonthName(monthNum) {
        const months = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
        return months[parseInt(monthNum, 10) - 1];
    }

    // --- Formulaire 1: Gestion des Aliments ---
    const alimentForm = document.getElementById('aliment-form');
    const alimentTableBody = document.querySelector('#aliment-table tbody');
    const alimentReportNumInput = document.getElementById('aliment-report-num');
    const alimentNameInput = document.getElementById('aliment-name');
    const alimentCategorySelect = document.getElementById('aliment-category');
    const alimentPercentageInput = document.getElementById('aliment-percentage');
    const alimentResetBtn = document.getElementById('aliment-reset-btn');

    let editingAlimentId = null;

    // Données par défaut pour le remplissage automatique du nom et du pourcentage
    const defaultAlimentValues = {
        "Additifs": { name: "Additif Commun", percentage: 2.0 },
        "Vitamine": { name: "Multi-vitamines", percentage: 0.5 },
        "Oligo-éléments": { name: "Mélange Oligo", percentage: 0.1 },
        "Céréales": { name: "Maïs", percentage: null }, // Pourcentage non pertinent
        "Protéines": { name: "Tourteaux de Soja", percentage: null }, // Pourcentage non pertinent
        "Sources de Calcium": { name: "Carbonate de Calcium", percentage: null },
        "Sources de Phosphore": { name: "Phosphate de Calcium", percentage: null },
        "Acides Aminés": { name: "Lysine", percentage: 0.2 },
        "Matiere Grasse": { name: "Huile de Palme", percentage: 1 },
        "Autres": { name: "", percentage: null } // Vide les champs pour "Autres"
    };

    function renderAlimentsTable() {
        alimentTableBody.innerHTML = '';
        alimentsData.forEach(aliment => {
            const row = alimentTableBody.insertRow();
            row.dataset.id = aliment.id;
            row.innerHTML = `
                <td>${aliment.reportNum}</td>
                <td>${aliment.name}</td>
                <td>${aliment.category}</td>
                <td>${aliment.percentage !== null ? aliment.percentage + '%' : '-'}</td>
                <td>
                    <button onclick="editAliment('${aliment.id}')">Modifier</button>
                    <button onclick="deleteAliment('${aliment.id}')">Supprimer</button>
                </td>
            `;
        });
        populateMatierePremiereSelects(); // Update other forms' selects
    }

    window.editAliment = (id) => {
        const aliment = alimentsData.find(a => a.id === id);
        if (aliment) {
            editingAlimentId = id;
            alimentReportNumInput.value = aliment.reportNum;
            alimentNameInput.value = aliment.name;
            alimentCategorySelect.value = aliment.category;
            alimentPercentageInput.value = aliment.percentage || '';
            // Gère l'état disabled basé sur la catégorie de l'aliment édité
            if (['Additifs', 'Vitamine', 'Oligo-éléments', 'Acides Aminés'].includes(aliment.category)) {
                alimentPercentageInput.disabled = false;
            } else {
                alimentPercentageInput.value = '';
                alimentPercentageInput.disabled = true;
            }
        }
    };

    window.deleteAliment = (id) => {
        if (confirm("Voulez-vous vraiment supprimer cet aliment ?")) {
            alimentsData = alimentsData.filter(a => a.id !== id);
            saveToLocalStorage('alimentsData', alimentsData);
            renderAlimentsTable();
            updateDashboardCharts(); // Update charts if relevant data changes
        }
    };

    alimentCategorySelect.addEventListener('change', () => {
        const category = alimentCategorySelect.value;

        if (defaultAlimentValues[category]) {
            const defaults = defaultAlimentValues[category];
            alimentNameInput.value = defaults.name;
            alimentPercentageInput.value = defaults.percentage !== null ? defaults.percentage : '';
            alimentPercentageInput.disabled = defaults.percentage === null;
        } else {
            // Si la catégorie n'a pas de valeurs par défaut spécifiques, vide les champs
            alimentNameInput.value = '';
            alimentPercentageInput.value = '';
            // Règle l'état disabled pour les catégories sans pourcentage (celles non incluses dans la liste)
            alimentPercentageInput.disabled = !['Additifs', 'Vitamine', 'Oligo-éléments', 'Acides Aminés'].includes(category);
        }
    });

    alimentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newAliment = {
            id: editingAlimentId || Date.now().toString(),
            reportNum: editingAlimentId ? alimentReportNumInput.value : generateReportNumber('ALM'),
            name: alimentNameInput.value,
            category: alimentCategorySelect.value,
            percentage: alimentPercentageInput.disabled ? null : parseFloat(alimentPercentageInput.value) || 0
        };

        if (editingAlimentId) {
            const index = alimentsData.findIndex(a => a.id === editingAlimentId);
            if (index > -1) {
                alimentsData[index] = newAliment;
            }
            editingAlimentId = null;
        } else {
            alimentsData.push(newAliment);
        }
        saveToLocalStorage('alimentsData', alimentsData);
        renderAlimentsTable();
        alimentForm.reset();
        alimentReportNumInput.value = "Auto-généré";
        alimentPercentageInput.disabled = true; // Remet à l'état désactivé après soumission
        alimentNameInput.value = ''; // Vide le nom après soumission
        alimentCategorySelect.value = ''; // Réinitialise la catégorie
        updateDashboardCharts(); // Update charts
    });

    alimentResetBtn.addEventListener('click', () => {
        alimentForm.reset();
        editingAlimentId = null;
        alimentReportNumInput.value = "Auto-généré";
        alimentNameInput.value = ''; // Vide le nom
        alimentPercentageInput.value = '';
        alimentPercentageInput.disabled = true;
        alimentCategorySelect.value = ''; // Réinitialise la catégorie
    });

    // --- Formulaire 2: Formule Alimentaire (Manuelle) ---
    const formuleForm = document.getElementById('formule-form');
    const formuleTableBody = document.querySelector('#formule-table tbody');
    const formuleReportNumInput = document.getElementById('formule-report-num');
    const typeElevageSelect = document.getElementById('type-elevage');
    const formuleMatierePremiereSelect = document.getElementById('formule-matiere-premiere');
    const quantiteAlimentInput = document.getElementById('quantite-aliment');
    const formuleResetBtn = document.getElementById('formule-reset-btn');
    const printFormule2Btn = document.getElementById('print-formule2-btn');

    let editingFormuleId = null;

    // This variable needs to be declared globally or passed
    const typeMatierePremiereRecueSelect = document.getElementById('type-matiere-premiere-recue');

    function populateMatierePremiereSelects() {
        formuleMatierePremiereSelect.innerHTML = '<option value="">-- Sélectionnez une matière première --</option>';
        typeMatierePremiereRecueSelect.innerHTML = '<option value="">-- Sélectionnez une matière première --</option>'; // For Matiere Reçue form
        alimentsData.forEach(aliment => {
            const option1 = document.createElement('option');
            option1.value = aliment.name;
            option1.textContent = aliment.name;
            formuleMatierePremiereSelect.appendChild(option1);

            const option2 = document.createElement('option');
            option2.value = aliment.name;
            option2.textContent = aliment.name;
            typeMatierePremiereRecueSelect.appendChild(option2);
        });
    }

    function renderFormulesTable() {
        formuleTableBody.innerHTML = '';
        formulesData.forEach(formule => {
            const row = formuleTableBody.insertRow();
            row.dataset.id = formule.id;
            row.innerHTML = `
                <td>${formule.reportNum}</td>
                <td>${formule.typeElevage}</td>
                <td>${formule.matierePremiere}</td>
                <td>${formule.quantiteKg} kg</td>
                <td>${formule.date}</td>
                <td>${getMonthName(formule.month)}</td>
                <td>${formule.responsible}</td>
                <td>
                    <button onclick="editFormule('${formule.id}')">Modifier</button>
                    <button onclick="deleteFormule('${formule.id}')">Supprimer</button>
                </td>
            `;
        });
    }

    window.editFormule = (id) => {
        const formule = formulesData.find(f => f.id === id);
        if (formule) {
            editingFormuleId = id;
            formuleReportNumInput.value = formule.reportNum;
            typeElevageSelect.value = formule.typeElevage;
            formuleMatierePremiereSelect.value = formule.matierePremiere;
            quantiteAlimentInput.value = formule.quantiteKg;
        }
    };

    window.deleteFormule = (id) => {
        if (confirm("Voulez-vous vraiment supprimer cette formule ?")) {
            formulesData = formulesData.filter(f => f.id !== id);
            saveToLocalStorage('formulesData', formulesData);
            renderFormulesTable();
            updateDashboardCharts(); // Update charts if data changes
        }
    };

    formuleForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const now = new Date();
        const newFormule = {
            id: editingFormuleId || Date.now().toString(),
            reportNum: editingFormuleId ? formuleReportNumInput.value : generateReportNumber('FORM'),
            typeElevage: typeElevageSelect.value,
            matierePremiere: formuleMatierePremiereSelect.value,
            quantiteKg: parseFloat(quantiteAlimentInput.value),
            date: getFormattedDate(now),
            month: (now.getMonth() + 1).toString().padStart(2, '0'),
            year: now.getFullYear().toString(),
            responsible: responsibleNameInput.value
        };

        if (editingFormuleId) {
            const index = formulesData.findIndex(f => f.id === editingFormuleId);
            if (index > -1) {
                formulesData[index] = newFormule;
            }
            editingFormuleId = null;
        } else {
            formulesData.push(newFormule);
        }
        saveToLocalStorage('formulesData', formulesData);
        renderFormulesTable();
        formuleForm.reset();
        formuleReportNumInput.value = "Auto-généré";
        updateDashboardCharts(); // Update charts
    });

    formuleResetBtn.addEventListener('click', () => {
        formuleForm.reset();
        editingFormuleId = null;
        formuleReportNumInput.value = "Auto-généré";
    });

    printFormule2Btn.addEventListener('click', () => {
        printSection('form-formule');
    });

    // --- Formulaire 3: Formule Alimentaire Automatique ---
    const autoFormuleForm = document.getElementById('auto-formule-form');
    const autoTypeElevageSelect = document.getElementById('auto-type-elevage');
    const autoNombreJoursInput = document.getElementById('auto-nombre-jours');
    const autoPhaseCroissanceDisplay = document.getElementById('auto-phase-croissance-display');
    const autoPhaseCroissanceValueInput = document.getElementById('auto-phase-croissance-value'); // Hidden input
    const generatedFormulaTableBody = document.querySelector('#generated-formula-table tbody');
    const formulaDetailsP = document.getElementById('formula-details');
    const generateAutoFormulaBtn = document.getElementById('generate-auto-formula-btn');
    const printFormule3Btn = document.getElementById('print-formule3-btn');

    // Define standard formulas (adjust as needed based on your real formulas)
    const predefinedFormulas = {
        "Poulet de Chair": {
            "Démarrage": [ // 1-21 jours
                { aliment: "Maïs", percentage: 50 },
                { aliment: "Soja", percentage: 30 },
                { aliment: "Tourteaux", percentage: 15 },
                { aliment: "Prémix Démarrage", percentage: 5 }
            ],
            "Croissance": [ // 22-42 jours
                { aliment: "Maïs", percentage: 55 },
                { aliment: "Soja", percentage: 25 },
                { aliment: "Tourteaux", percentage: 18 },
                { aliment: "Prémix Croissance", percentage: 2 }
            ],
            "Finition": [ // 43+ jours
                { aliment: "Maïs", percentage: 60 },
                { aliment: "Soja", percentage: 20 },
                { aliment: "Tourteaux", percentage: 17 },
                { aliment: "Prémix Finition", percentage: 3 }
            ]
        },
        "Poule Pondeuse": {
            "Démarrage": [ // 1-8 semaines
                { aliment: "Maïs", percentage: 45 },
                { aliment: "Soja", percentage: 35 },
                { aliment: "Farine de poisson", percentage: 10 },
                { aliment: "Prémix Pondeuse Démarrage", percentage: 10 }
            ],
            "Croissance": [ // 9-18 semaines
                { aliment: "Maïs", percentage: 50 },
                { aliment: "Soja", percentage: 30 },
                { aliment: "Farine de poisson", percentage: 15 },
                { aliment: "Prémix Pondeuse Croissance", percentage: 5 }
            ],
            "Pondeuse Phase 1": [ // 19-40 semaines
                { aliment: "Maïs", percentage: 52 },
                { aliment: "Soja", percentage: 25 },
                { aliment: "Carbonate de Calcium", percentage: 10 },
                { aliment: "Prémix Pondeuse Phase 1", percentage: 13 }
            ],
            "Pondeuse Phase 2": [ // 41+ semaines
                { aliment: "Maïs", percentage: 50 },
                { aliment: "Soja", percentage: 23 },
                { aliment: "Carbonate de Calcium", percentage: 12 },
                { aliment: "Prémix Pondeuse Phase 2", percentage: 15 }
            ]
        },
        "Dinde": {
            "Démarrage": [ // 1-4 semaines
                { aliment: "Maïs", percentage: 50 },
                { aliment: "Soja", percentage: 30 },
                { aliment: "Farine de luzerne", percentage: 10 },
                { aliment: "Prémix Dinde Démarrage", percentage: 10 }
            ],
            "Croissance": [ // 5-12 semaines
                { aliment: "Maïs", percentage: 55 },
                { aliment: "Soja", percentage: 25 },
                { aliment: "Farine de luzerne", percentage: 15 },
                { aliment: "Prémix Dinde Croissance", percentage: 5 }
            ],
            "Finition": [ // 13+ semaines
                { aliment: "Maïs", percentage: 60 },
                { aliment: "Soja", percentage: 20 },
                { aliment: "Farine de luzerne", percentage: 17 },
                { aliment: "Prémix Dinde Finition", percentage: 3 }
            ]
        }
    };

    function getPhaseDeCroissance(typeElevage, nombreJours) {
        if (typeElevage === "Poulet de Chair") {
            if (nombreJours >= 1 && nombreJours <= 21) return "Démarrage";
            if (nombreJours >= 22 && nombreJours <= 42) return "Croissance";
            if (nombreJours >= 43) return "Finition";
        } else if (typeElevage === "Poule Pondeuse") {
            const nombreSemaines = Math.ceil(nombreJours / 7);
            if (nombreSemaines >= 1 && nombreSemaines <= 8) return "Démarrage";
            if (nombreSemaines >= 9 && nombreSemaines <= 18) return "Croissance";
            if (nombreSemaines >= 19 && nombreSemaines <= 40) return "Pondeuse Phase 1";
            if (nombreSemaines >= 41) return "Pondeuse Phase 2";
        } else if (typeElevage === "Dinde") {
            if (nombreJours >= 1 && nombreJours <= 28) return "Démarrage"; // 4 weeks
            if (nombreJours >= 29 && nombreJours <= 84) return "Croissance"; // 12 weeks (4+8)
            if (nombreJours >= 85) return "Finition"; // 12+ weeks
        }
        return "Non définie";
    }

    autoFormuleForm.addEventListener('input', () => {
        const typeElevage = autoTypeElevageSelect.value;
        const nombreJours = parseInt(autoNombreJoursInput.value, 10);

        if (typeElevage && !isNaN(nombreJours) && nombreJours > 0) {
            const phase = getPhaseDeCroissance(typeElevage, nombreJours);
            autoPhaseCroissanceDisplay.value = phase;
            autoPhaseCroissanceValueInput.value = phase; // Store the actual value
        } else {
            autoPhaseCroissanceDisplay.value = "-- S'affiche automatiquement --";
            autoPhaseCroissanceValueInput.value = "";
        }
    });

    autoFormuleForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const typeElevage = autoTypeElevageSelect.value;
        const nombreJours = parseInt(autoNombreJoursInput.value, 10);
        const phaseCroissance = autoPhaseCroissanceValueInput.value; // Get from hidden input

        generatedFormulaTableBody.innerHTML = '';
        formulaDetailsP.textContent = "Sélectionnez les options ci-dessus et cliquez sur 'Générer' pour voir la formule.";

        if (!typeElevage || !nombreJours || nombreJours <= 0 || !phaseCroissance || phaseCroissance === "Non définie") {
            alert("Veuillez sélectionner un type d'élevage, un nombre de jours valide et s'assurer que la phase de croissance est définie.");
            return;
        }

        const formula = predefinedFormulas[typeElevage]?.[phaseCroissance];

        if (formula) {
            formulaDetailsP.textContent = `Formule pour ${typeElevage}, Phase: ${phaseCroissance}, Jours: ${nombreJours}`;
            formula.forEach(item => {
                let percentageDisplay = item.percentage + '%';
                // Quantities based on 100kg total mix
                let quantityKg = (item.percentage).toFixed(2); // If total is 100kg, percentage is directly kg
                let quantityG = (item.percentage * 1000 / 100).toFixed(0); // If 1000g total (1kg), percentage of 1000g

                const row = generatedFormulaTableBody.insertRow();
                row.innerHTML = `
                    <td>${item.aliment}</td>
                    <td>${percentageDisplay}</td>
                    <td>${quantityG} g</td>
                    <td>${quantityKg} kg</td>
                `;
            });
        } else {
            formulaDetailsP.textContent = `Aucune formule prédéfinie trouvée pour ${typeElevage} en phase ${phaseCroissance}.`;
        }
    });

    printFormule3Btn.addEventListener('click', () => {
        printSection('form-formule-auto');
    });

    // --- Formulaire 4: Matière Reçue à la Provende ---
    const matiereRecueForm = document.getElementById('matiere-recue-form');
    const matiereRecueTableBody = document.querySelector('#matiere-recue-table tbody');
    const recueReportNumInput = document.getElementById('recue-report-num');
    // typeMatierePremiereRecueSelect est déjà déclaré plus haut comme const
    const quantiteRecueInput = document.getElementById('quantite-recue');
    const matiereRecueResetBtn = document.getElementById('matiere-recue-reset-btn');

    let editingMatiereRecueId = null;

    function renderMatiereRecueTable() {
        matiereRecueTableBody.innerHTML = '';
        matiereRecueData.forEach(item => {
            const row = matiereRecueTableBody.insertRow();
            row.dataset.id = item.id;
            row.innerHTML = `
                <td>${item.reportNum}</td>
                <td>${item.matierePremiere}</td>
                <td>${item.quantiteRecue} kg</td>
                <td>${item.date}</td>
                <td>${item.responsible}</td>
                <td>
                    <button onclick="editMatiereRecue('${item.id}')">Modifier</button>
                    <button onclick="deleteMatiereRecue('${item.id}')">Supprimer</button>
                </td>
            `;
        });
    }

    window.editMatiereRecue = (id) => {
        const item = matiereRecueData.find(m => m.id === id);
        if (item) {
            editingMatiereRecueId = id;
            recueReportNumInput.value = item.reportNum;
            typeMatierePremiereRecueSelect.value = item.matierePremiere;
            quantiteRecueInput.value = item.quantiteRecue;
        }
    };

    window.deleteMatiereRecue = (id) => {
        if (confirm("Voulez-vous vraiment supprimer cette entrée de matière reçue ?")) {
            matiereRecueData = matiereRecueData.filter(m => m.id !== id);
            saveToLocalStorage('matiereRecueData', matiereRecueData);
            renderMatiereRecueTable();
            updateDashboardCharts(); // Update charts
        }
    };

    matiereRecueForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const now = new Date();
        const newItem = {
            id: editingMatiereRecueId || Date.now().toString(),
            reportNum: editingMatiereRecueId ? recueReportNumInput.value : generateReportNumber('MTR'),
            matierePremiere: typeMatierePremiereRecueSelect.value,
            quantiteRecue: parseFloat(quantiteRecueInput.value),
            date: getFormattedDate(now),
            responsible: responsibleNameInput.value
        };

        if (editingMatiereRecueId) {
            const index = matiereRecueData.findIndex(m => m.id === editingMatiereRecueId);
            if (index > -1) {
                matiereRecueData[index] = newItem;
            }
            editingMatiereRecueId = null;
        } else {
            matiereRecueData.push(newItem);
        }
        saveToLocalStorage('matiereRecueData', matiereRecueData);
        renderMatiereRecueTable();
        matiereRecueForm.reset();
        recueReportNumInput.value = "Auto-généré";
        updateDashboardCharts(); // Update charts
    });

    matiereRecueResetBtn.addEventListener('click', () => {
        matiereRecueForm.reset();
        editingMatiereRecueId = null;
        recueReportNumInput.value = "Auto-généré";
    });

    // --- Formulaire 5: Production ---
    const productionForm = document.getElementById('production-form');
    const productionTableBody = document.querySelector('#production-table tbody');
    const productionReportNumInput = document.getElementById('production-report-num');
    const productionTypeElevageSelect = document.getElementById('production-type-elevage');
    const productionPhaseCroissanceSelect = document.getElementById('production-phase-croissance');
    const quantiteSacsProduitInput = document.getElementById('quantite-sacs-produit');
    const productionResetBtn = document.getElementById('production-reset-btn');

    let editingProductionId = null;

    // Define phases for the production form based on élevage type
    const productionPhases = {
        "Poulet de Chair": ["Démarrage", "Croissance", "Finition"],
        "Poule Pondeuse": ["Démarrage", "Croissance", "Pondeuse Phase 1", "Pondeuse Phase 2"],
        "Dinde": ["Démarrage", "Croissance", "Finition"]
    };

    productionTypeElevageSelect.addEventListener('change', () => {
        const type = productionTypeElevageSelect.value;
        productionPhaseCroissanceSelect.innerHTML = '<option value="">-- Sélectionnez une phase --</option>';
        if (type && productionPhases[type]) {
            productionPhases[type].forEach(phase => {
                const option = document.createElement('option');
                option.value = phase;
                option.textContent = phase;
                productionPhaseCroissanceSelect.appendChild(option);
            });
        }
    });

    function renderProductionTable() {
        productionTableBody.innerHTML = '';
        productionData.forEach(prod => {
            const row = productionTableBody.insertRow();
            row.dataset.id = prod.id;
            row.innerHTML = `
                <td>${prod.reportNum}</td>
                <td>${prod.typeElevage}</td>
                <td>${prod.phaseCroissance}</td>
                <td>${prod.quantiteSacs} sacs</td>
                <td>${prod.date}</td>
                <td>${getMonthName(prod.month)}</td>
                <td>${prod.year}</td>
                <td>${prod.responsible}</td>
                <td>
                    <button onclick="editProduction('${prod.id}')">Modifier</button>
                    <button onclick="deleteProduction('${prod.id}')">Supprimer</button>
                </td>
            `;
        });
    }

    window.editProduction = (id) => {
        const prod = productionData.find(p => p.id === id);
        if (prod) {
            editingProductionId = id;
            productionReportNumInput.value = prod.reportNum;
            productionTypeElevageSelect.value = prod.typeElevage;
            // Manually trigger change to populate phases
            productionTypeElevageSelect.dispatchEvent(new Event('change'));
            productionPhaseCroissanceSelect.value = prod.phaseCroissance;
            quantiteSacsProduitInput.value = prod.quantiteSacs;
        }
    };

    window.deleteProduction = (id) => {
        if (confirm("Voulez-vous vraiment supprimer cette entrée de production ?")) {
            productionData = productionData.filter(p => p.id !== id);
            saveToLocalStorage('productionData', productionData);
            renderProductionTable();
            updateDashboardCharts(); // Update charts
        }
    };

    productionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const now = new Date();
        const newProduction = {
            id: editingProductionId || Date.now().toString(),
            reportNum: editingProductionId ? productionReportNumInput.value : generateReportNumber('PROD'),
            typeElevage: productionTypeElevageSelect.value,
            phaseCroissance: productionPhaseCroissanceSelect.value,
            quantiteSacs: parseInt(quantiteSacsProduitInput.value, 10),
            date: getFormattedDate(now),
            month: (now.getMonth() + 1).toString().padStart(2, '0'),
            year: now.getFullYear().toString(),
            responsible: responsibleNameInput.value
        };

        if (editingProductionId) {
            const index = productionData.findIndex(p => p.id === editingProductionId);
            if (index > -1) {
                productionData[index] = newProduction;
            }
            editingProductionId = null;
        } else {
            productionData.push(newProduction);
        }
        saveToLocalStorage('productionData', productionData);
        renderProductionTable();
        productionForm.reset();
        productionReportNumInput.value = "Auto-généré";
        productionPhaseCroissanceSelect.innerHTML = '<option value="">-- Sélectionnez une phase --</option>'; // Reset phase dropdown
        updateDashboardCharts(); // Update charts
    });

    productionResetBtn.addEventListener('click', () => {
        productionForm.reset();
        editingProductionId = null;
        productionReportNumInput.value = "Auto-généré";
        productionPhaseCroissanceSelect.innerHTML = '<option value="">-- Sélectionnez une phase --</option>'; // Reset phase dropdown
    });


    // --- Bilan des Matières Premières ---
    const bilanTimeFilter = document.getElementById('bilan-time-filter');
    const bilanDatePicker = document.getElementById('bilan-date-picker');
    const bilanMonthPicker = document.getElementById('bilan-month-picker');
    const bilanYearPicker = document.getElementById('bilan-year-picker');
    const showBilanBtn = document.getElementById('show-bilan-btn');
    const bilanPeriodInfo = document.getElementById('bilan-period-info');
    const bilanTableBody = document.querySelector('#bilan-table tbody');
    const printBilanBtn = document.getElementById('print-bilan-btn');

    // Populate year picker
    function populateYearPicker() {
        const currentYear = new Date().getFullYear();
        bilanYearPicker.innerHTML = '<option value="">Sélectionnez une année</option>';
        for (let i = currentYear; i >= currentYear - 5; i--) { // Last 5 years + current
            const option = document.createElement('option');
            option.value = i.toString();
            option.textContent = i.toString();
            bilanYearPicker.appendChild(option);
        }
    }

    bilanTimeFilter.addEventListener('change', () => {
        bilanDatePicker.style.display = 'none';
        bilanMonthPicker.style.display = 'none';
        bilanYearPicker.style.display = 'none';

        const filter = bilanTimeFilter.value;
        if (filter === 'jour') {
            bilanDatePicker.style.display = 'block';
        } else if (filter === 'mois') {
            bilanMonthPicker.style.display = 'block';
            bilanYearPicker.style.display = 'block';
        } else if (filter === 'annee') {
            bilanYearPicker.style.display = 'block';
        }
        // Automatically trigger bilan update on filter change if no date/month/year is required
        if (filter === 'global') {
            showBilanBtn.click();
        }
    });

    showBilanBtn.addEventListener('click', () => {
        const filterType = bilanTimeFilter.value;
        let filteredFormules = [];
        let filteredMatiereRecue = [];
        let periodInfo = "Bilan global";

        const today = getFormattedDate(new Date());
        const currentMonthNum = (new Date().getMonth() + 1).toString().padStart(2, '0');
        const currentYear = new Date().getFullYear().toString();

        if (filterType === 'jour') {
            const selectedDate = bilanDatePicker.value;
            if (!selectedDate) {
                alert("Veuillez sélectionner une date pour le filtre par jour.");
                return;
            }
            filteredFormules = formulesData.filter(f => f.date === selectedDate);
            filteredMatiereRecue = matiereRecueData.filter(m => m.date === selectedDate);
            periodInfo = `Bilan du ${selectedDate}`;
        } else if (filterType === 'mois') {
            const selectedMonth = bilanMonthPicker.value;
            const selectedYear = bilanYearPicker.value;
            if (!selectedMonth || !selectedYear) {
                alert("Veuillez sélectionner un mois et une année pour le filtre par mois.");
                return;
            }
            filteredFormules = formulesData.filter(f => f.month === selectedMonth && f.year === selectedYear);
            filteredMatiereRecue = matiereRecueData.filter(m => {
                const itemDate = new Date(m.date);
                return (itemDate.getMonth() + 1).toString().padStart(2, '0') === selectedMonth && itemDate.getFullYear().toString() === selectedYear;
            });
            periodInfo = `Bilan de ${getMonthName(selectedMonth)} ${selectedYear}`;
        } else if (filterType === 'annee') {
            const selectedYear = bilanYearPicker.value;
            if (!selectedYear) {
                alert("Veuillez sélectionner une année pour le filtre par année.");
                return;
            }
            filteredFormules = formulesData.filter(f => f.year === selectedYear);
            filteredMatiereRecue = matiereRecueData.filter(m => new Date(m.date).getFullYear().toString() === selectedYear);
            periodInfo = `Bilan de l'année ${selectedYear}`;
        } else { // 'global' (default)
            filteredFormules = formulesData;
            filteredMatiereRecue = matiereRecueData;
            // No specific date/month/year for global
        }

        bilanPeriodInfo.textContent = periodInfo;

        // Calculate total received and used
        const totalReceived = {};
        filteredMatiereRecue.forEach(item => {
            totalReceived[item.matierePremiere] = (totalReceived[item.matierePremiere] || 0) + item.quantiteRecue;
        });

        const totalUsed = {};
        filteredFormules.forEach(formule => {
            // Need to get the actual percentage from alimentsData for this formule.matierePremiere
            // This assumes formule.matierePremiere is the actual name of an aliment
            const alimentDetail = alimentsData.find(a => a.name === formule.matierePremiere);
            if (alimentDetail && alimentDetail.percentage !== null) {
                // If it's an additive type, the formula quantity is for the mix,
                // so we calculate the usage of the additive itself based on its percentage
                // This logic might need adjustment based on how 'quantiteKg' in formulesData is intended.
                // Assuming quantiteKg in formule means the total quantity of the *mix* produced.
                // If so, usage of an ingredient is (ingredient_percentage / 100) * total_mix_quantity
                totalUsed[formule.matierePremiere] = (totalUsed[formule.matierePremiere] || 0) + (formule.quantiteKg * (alimentDetail.percentage / 100));
            } else {
                // For main ingredients (like Maize, Soya) where quantiteKg directly reflects usage
                totalUsed[formule.matierePremiere] = (totalUsed[formule.matierePremiere] || 0) + formule.quantiteKg;
            }
        });


        bilanTableBody.innerHTML = '';
        const allMatiereNames = new Set([
            ...Object.keys(totalReceived),
            ...Object.keys(totalUsed),
            ...alimentsData.map(a => a.name) // Include all defined aliments
        ]);

        allMatiereNames.forEach(matiere => {
            const received = totalReceived[matiere] || 0;
            const used = totalUsed[matiere] || 0;
            const balance = received - used;

            const row = bilanTableBody.insertRow();
            row.innerHTML = `
                <td>${matiere}</td>
                <td>${received.toFixed(2)} kg</td>
                <td>${used.toFixed(2)} kg</td>
                <td>${balance.toFixed(2)} kg</td>
            `;
            if (balance < 0) {
                row.classList.add('deficit'); // Add a class for styling if there's a deficit
            } else if (balance > 0) {
                row.classList.add('surplus'); // Add a class for styling if there's a surplus
            }
        });

        if (allMatiereNames.size === 0) {
            bilanTableBody.innerHTML = '<tr><td colspan="4">Aucune donnée disponible pour la période sélectionnée.</td></tr>';
        }
    });

    printBilanBtn.addEventListener('click', () => {
        printSection('bilan-section');
    });


    // --- Dashboard Charts (using Chart.js) ---
    let productionChart;
    let matiereRecueChart;

    function updateDashboardCharts() {
        // Production Chart
        const productionByMonth = {};
        productionData.forEach(prod => {
            const monthYear = `${prod.month}-${prod.year}`;
            productionByMonth[monthYear] = (productionByMonth[monthYear] || 0) + prod.quantiteSacs;
        });

        const sortedProductionMonths = Object.keys(productionByMonth).sort((a, b) => {
            const [mA, yA] = a.split('-');
            const [mB, yB] = b.split('-');
            return new Date(yA, mA - 1) - new Date(yB, mB - 1);
        });

        const productionLabels = sortedProductionMonths.map(my => {
            const [monthNum, year] = my.split('-');
            return `${getMonthName(monthNum)} ${year}`;
        });
        const productionValues = sortedProductionMonths.map(my => productionByMonth[my]);

        const productionCtx = document.getElementById('productionChart').getContext('2d');
        if (productionChart) {
            productionChart.destroy();
        }
        productionChart = new Chart(productionCtx, {
            type: 'bar',
            data: {
                labels: productionLabels,
                datasets: [{
                    label: 'Production (Sacs)',
                    data: productionValues,
                    backgroundColor: 'rgba(75, 192, 192, 0.6)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Production Totale par Mois'
                    }
                }
            }
        });

        // Matière Première Reçue Chart (Top 5)
        const matiereRecueTotals = {};
        matiereRecueData.forEach(item => {
            matiereRecueTotals[item.matierePremiere] = (matiereRecueTotals[item.matierePremiere] || 0) + item.quantiteRecue;
        });

        const sortedMatiereRecue = Object.entries(matiereRecueTotals).sort(([, a], [, b]) => b - a);
        const top5MatiereRecue = sortedMatiereRecue.slice(0, 5);

        const matiereRecueLabels = top5MatiereRecue.map(entry => entry[0]);
        const matiereRecueValues = top5MatiereRecue.map(entry => entry[1]);

        const matiereRecueCtx = document.getElementById('matiereRecueChart').getContext('2d');
        if (matiereRecueChart) {
            matiereRecueChart.destroy();
        }
        matiereRecueChart = new Chart(matiereRecueCtx, {
            type: 'pie',
            data: {
                labels: matiereRecueLabels,
                datasets: [{
                    label: 'Quantité Reçue (kg)',
                    data: matiereRecueValues,
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.6)',
                        'rgba(54, 162, 235, 0.6)',
                        'rgba(255, 206, 86, 0.6)',
                        'rgba(75, 192, 192, 0.6)',
                        'rgba(153, 102, 255, 0.6)'
                    ],
                    borderColor: [
                        'rgba(255, 99, 132, 1)',
                        'rgba(54, 162, 235, 1)',
                        'rgba(255, 206, 86, 1)',
                        'rgba(75, 192, 192, 1)',
                        'rgba(153, 102, 255, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Top 5 Matières Premières Reçues (kg)'
                    }
                }
            }
        });
    }

    // --- Print Functionality ---
    function printSection(sectionId) {
        const printContent = document.getElementById(sectionId).outerHTML;
        const originalBody = document.body.innerHTML;
        const responsible = responsibleNameInput.value;
        const currentDateTime = `${currentDateElement.textContent} ${currentTimeElement.textContent}`;

        document.body.innerHTML = `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
                <p style="text-align: right; font-size: 0.9em;">Responsable: ${responsible || 'Non défini'}</p>
                <p style="text-align: right; font-size: 0.9em;">Date & Heure: ${currentDateTime}</p>
                ${printContent}
            </div>
        `;
        window.print();
        document.body.innerHTML = originalBody;
        // Re-attach event listeners after restoring innerHTML if needed,
        // or ensure that your current setup with DOMContentLoaded handles it.
        // For this script, since all listeners are inside DOMContentLoaded, a full reload
        // or re-initialization might be needed for dynamic elements after print.
        // A simpler approach for single-page apps is to hide/show elements for print.
        location.reload(); // Simple way to reset state after print
    }
    window.printSection = printSection; // Make it globally available

    // Initial renders and chart updates
    renderAlimentsTable();
    renderFormulesTable();
    renderMatiereRecueTable();
    renderProductionTable();
    populateMatierePremiereSelects();
    populateYearPicker();
    updateDashboardCharts();
});




//CODE DE PROTECTION



// Définis le mot de passe requis
const motDePasseRequis = '00P1';

// Demande à l'utilisateur d'entrer le mot de passe
let motDePasseSaisi = prompt('Veuillez entrer le mot de passe pour accéder à l\'application.');

// Vérifie si le mot de passe saisi est correct
if (motDePasseSaisi === motDePasseRequis) {
  // Le mot de passe est correct, tu peux continuer
  alert('Accès accordé !');
  // Ici, tu peux mettre tout le code de ton application
  // Par exemple, afficher le contenu de la page
} else {
  // Le mot de passe est incorrect
  alert('Mot de passe incorrect. Accès refusé !');
  // Tu peux rediriger l'utilisateur ou cacher le contenu
  window.location.href = ''; // Exemple de redirection
}
